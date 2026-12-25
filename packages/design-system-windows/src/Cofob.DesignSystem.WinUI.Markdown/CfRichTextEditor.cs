using System.Text.RegularExpressions;
using Microsoft.UI.Input;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.ApplicationModel.DataTransfer;
using Windows.System;
using Windows.UI.Core;

namespace Cofob.DesignSystem;

/// <summary>
/// A field for text with headings, lists, links, bold, italic, and code. The value is Markdown. For text without formats, use a
/// TextBox.
/// </summary>
/// <remarks>
/// Keys: Ctrl+B, Ctrl+I, Ctrl+E for code, Ctrl+K for a link, Ctrl+Shift+7 and Ctrl+Shift+8 for lists, Ctrl+Z, and Ctrl+Y. At the
/// start of a line, <c># </c>, <c>- </c>, and <c>1. </c> make a heading and lists. Backspace at the start of such a line makes it a
/// paragraph again. Of quotes, code blocks, tables, images, and lists in lists, only the text stays.
/// </remarks>
public sealed partial class CfRichTextEditor : CfField, ICfField
{
    static DependencyProperty Register(string name, Type type, object? value, Action<CfRichTextEditor> changed) =>
        DependencyProperty.Register(name, type, typeof(CfRichTextEditor), new(value, (target, _) => changed((CfRichTextEditor)target)));

    /// <summary>The Markdown of the text.</summary>
    public static readonly DependencyProperty ValueProperty = Register(nameof(Value), typeof(string), "", editor => editor.Read());

    /// <summary>The text of the empty field.</summary>
    public static readonly DependencyProperty PlaceholderTextProperty = Register(nameof(PlaceholderText), typeof(string), "", editor => editor.Update());

    /// <summary>The largest number of characters without the signs of Markdown. 0 is no limit.</summary>
    public static readonly DependencyProperty MaxLengthProperty = Register(nameof(MaxLength), typeof(int), 0, editor => editor.Update());

    /// <summary>A person can read and copy the text but not change it.</summary>
    public static readonly DependencyProperty IsReadOnlyProperty = Register(nameof(IsReadOnly), typeof(bool), false, editor => editor.Update());

    /// <summary>The formats that the text can have. Undo and Redo have no effect here.</summary>
    public static readonly DependencyProperty FormatsProperty =
        Register(nameof(Formats), typeof(CfRichTextTools), CfRichTextTools.All, editor => editor.Restrict());

    /// <summary>The buttons over the text. With None, only the keys work.</summary>
    public static readonly DependencyProperty ToolsProperty =
        Register(nameof(Tools), typeof(CfRichTextTools), CfRichTextTools.All, editor => editor.Update());

    /// <summary>More buttons at the end of the tools.</summary>
    public static readonly DependencyProperty ActionsProperty = Register(nameof(Actions), typeof(object), null, editor => editor.Update());

    /// <summary>The smallest height of the text. Without it, <c>Cf.Size</c> sets the height.</summary>
    public static readonly DependencyProperty MinTextHeightProperty = Register(nameof(MinTextHeight), typeof(double), 0d, editor => editor.UpdateSize());

    /// <summary>The largest height of the text. A longer text scrolls.</summary>
    public static readonly DependencyProperty MaxTextHeightProperty =
        Register(nameof(MaxTextHeight), typeof(double), double.PositiveInfinity, editor => editor.UpdateSize());

    static readonly DependencyProperty baseSizeProperty = Register("BaseSize", typeof(double), 14d, editor => editor.Draw());

    /// <summary>The history has at most this number of texts.</summary>
    const int historyLength = 200;

    enum Change
    {
        Command,
        Typed,
        Deleted,
    }

    readonly record struct State(RichText Text, int Start, int End);

    readonly RichEditBox input = new();
    readonly CfFieldFrame frame = new();
    readonly RichTextToolbar toolbar;
    readonly TextBlock counter = new() { Visibility = Visibility.Collapsed };
    readonly DispatcherTimer pause = new() { Interval = TimeSpan.FromSeconds(1) };
    readonly List<State> undo = [], redo = [];

    RichText text = RichText.Parse("");

    /// <summary>The lines with their current look.</summary>
    RichText? drawn;

    /// <summary>The formats of the next character.</summary>
    RichTextStyle? pending;
    (int Start, int End) selection;
    (Change Kind, int Position, long Time) last;
    string markdown = "";
    bool isComposing, isChanged, hasNews, isWaiting;

    /// <summary>Creates the editor.</summary>
    public CfRichTextEditor()
    {
        toolbar = new(this);
        // Without a style of its own, the frame has the template of the theme.
        frame.SetBrush(ForegroundProperty, CfColor.Text);
        frame.Content = new StackPanel { Children = { toolbar, input } };
        Content = frame;
        MessageEnd = counter;
        counter.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted).SetResource(TextBlock.FontSizeProperty, "CfFontSm");

        input.Style = (Style)Application.Current.Resources["CfBareRichTextStyle"];
        input.DisabledFormattingAccelerators = DisabledFormattingAccelerators.All;
        input.ClipboardCopyFormat = RichEditClipboardFormat.PlainText;
        input.AllowDrop = false;
        // The editor has its own history, because that of the control has no steps for the formats here.
        input.TextDocument.UndoLimit = 0;
        input.TextChanging += (_, _) => OnTextChanging();
        input.SelectionChanged += (_, _) => OnSelectionChanged();
        input.TextCompositionStarted += (_, _) => isComposing = true;
        input.TextCompositionEnded += (_, _) =>
        {
            isComposing = false;
            Draw(selection.Start, selection.End);
        };
        input.PreviewKeyDown += (_, args) =>
        {
            if (!isComposing) args.Handled = OnKey(args.Key, IsDown(VirtualKey.Control), IsDown(VirtualKey.Shift), IsDown(VirtualKey.Menu));
        };
        input.Paste += async (_, args) =>
        {
            args.Handled = true;
            await Paste(Clipboard.GetContent());
        };
        input.GotFocus += (_, _) => frame.IsFocusShown = true;
        input.LostFocus += (_, _) => frame.IsFocusShown = false;
        pause.Tick += (_, _) =>
        {
            pause.Stop();
            FrameworkElementAutomationPeer.CreatePeerForElement(input)?.RaiseNotificationEvent(
                AutomationNotificationKind.ActionCompleted, AutomationNotificationProcessing.MostRecent,
                $"{Labels.CharactersLeft}: {MaxLength - text.Text.Length}", nameof(CfRichTextEditor));
        };

        IsEnabledChanged += (_, _) => Update();
        ActualThemeChanged += (_, _) => Draw();
        Loaded += (_, _) =>
        {
            UpdateSize();
            Draw();
        };
        Unloaded += (_, _) => pause.Stop();
        RegisterPropertyChangedCallback(Cf.SizeProperty, (_, _) => UpdateSize());
        RegisterPropertyChangedCallback(Cf.ErrorProperty, (_, _) =>
            frame.ErrorVisibility = Cf.GetError(this).Length > 0 ? Visibility.Visible : Visibility.Collapsed);
        RegisterPropertyChangedCallback(Cf.IsRequiredProperty, (_, _) => AutomationProperties.SetIsRequiredForForm(this, Cf.GetIsRequired(this)));
        RegisterPropertyChangedCallback(AutomationProperties.NameProperty, (_, _) => AutomationProperties.SetName(input, AutomationProperties.GetName(this)));
        UpdateSize();
        Update();

        static bool IsDown(VirtualKey key) => InputKeyboardSource.GetKeyStateForCurrentThread(key).HasFlag(CoreVirtualKeyStates.Down);
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Value
    {
        get
        {
            Write();
            return (string)GetValue(ValueProperty);
        }
        set
        {
            Write();
            SetValue(ValueProperty, value);
        }
    }
    public string PlaceholderText { get => (string)GetValue(PlaceholderTextProperty); set => SetValue(PlaceholderTextProperty, value); }
    public int MaxLength { get => (int)GetValue(MaxLengthProperty); set => SetValue(MaxLengthProperty, value); }
    public bool IsReadOnly { get => (bool)GetValue(IsReadOnlyProperty); set => SetValue(IsReadOnlyProperty, value); }
    public CfRichTextTools Formats { get => (CfRichTextTools)GetValue(FormatsProperty); set => SetValue(FormatsProperty, value); }
    public CfRichTextTools Tools { get => (CfRichTextTools)GetValue(ToolsProperty); set => SetValue(ToolsProperty, value); }
    public object? Actions { get => GetValue(ActionsProperty); set => SetValue(ActionsProperty, value); }
    public double MinTextHeight { get => (double)GetValue(MinTextHeightProperty); set => SetValue(MinTextHeightProperty, value); }
    public double MaxTextHeight { get => (double)GetValue(MaxTextHeightProperty); set => SetValue(MaxTextHeightProperty, value); }
#pragma warning restore CS1591

    /// <summary>The levels in the menu of the text styles, from 1 to 6.</summary>
    public IReadOnlyList<int> HeadingLevels { get; set => Set(ref field, value); } = new[] { 1, 2, 3 };

    /// <summary>The protocols that a new link can have.</summary>
    public IReadOnlyList<string> LinkProtocols { get; set; } = MarkdownUrl.LinkProtocols;

    /// <summary>The texts of the tools.</summary>
    public CfRichTextLabels Labels { get; set => Set(ref field, value); } = new();

    /// <summary>Pasted Markdown becomes text with formats.</summary>
    public bool ReadsPastedMarkdown { get; set; } = true;

    /// <summary>The text without formats. Its lines end with a line feed.</summary>
    public string Text => text.Text.Replace('\r', '\n');

    /// <summary>There is a change to take back.</summary>
    public bool CanUndo => undo.Count > 0;

    /// <summary>There is a change to make again.</summary>
    public bool CanRedo => redo.Count > 0;

    /// <summary>The text changed, but not through <see cref="Value"/>.</summary>
    public event EventHandler<string>? ValueChanged;

    /// <summary>The cursor or the selection moved, or a format changed. Buttons of your own can read <see cref="IsActive"/> then.</summary>
    public event EventHandler? StateChanged;

    bool ICfField.IsEmpty => string.IsNullOrWhiteSpace(text.Text);

    /// <summary>The name and the error of the field are for the text, and not for the first tool.</summary>
    protected override Control[] Controls => [input];

    /// <summary>The control with the text.</summary>
    internal RichEditBox Input => input;

    internal FrameworkElement Toolbar => toolbar;

    /// <summary>The level of the heading at the cursor, or 0.</summary>
    public int HeadingLevel => text.Lines[text.Locate(selection.Start).Line].Level;

    bool IsLocked => !IsEnabled || IsReadOnly;

    /// <summary>Moves the focus to the text.</summary>
    public bool FocusInput() => input.Focus(FocusState.Programmatic);

    /// <summary>The text as HTML, for example for an email.</summary>
    public string ToHtml() => text.ToHtml();

    /// <summary>The selected text, or the next character, has the format.</summary>
    public bool IsActive(CfRichTextTools format)
    {
        var (start, end) = selection;
        return format switch
        {
            CfRichTextTools.Bold => Has(style => style.IsBold),
            CfRichTextTools.Italic => Has(style => style.IsItalic),
            CfRichTextTools.Code => Has(style => style.IsCode),
            CfRichTextTools.Link => text.LinkAt(start, end) is not null,
            CfRichTextTools.Headings => HeadingLevel > 0,
            CfRichTextTools.BulletList => HasKind(RichTextKind.Bullet),
            CfRichTextTools.NumberedList => HasKind(RichTextKind.Number),
            _ => false,
        };

        bool Has(Func<RichTextStyle, bool> test) => start == end ? test(NextStyle) : text.All(start, end, test);

        bool HasKind(RichTextKind kind)
        {
            var (first, last) = text.LinesOf(start, end);
            return Enumerable.Range(first, last - first + 1).All(line => text.Lines[line].Kind == kind);
        }
    }

    RichTextStyle NextStyle => pending ?? text.StyleFor(selection.Start, selection.End);

    /// <summary>
    /// Turns Bold, Italic, Code, BulletList, or NumberedList on or off for the selected text, or for the next characters. Link opens
    /// the form for the address.
    /// </summary>
    public void Toggle(CfRichTextTools format)
    {
        if (!Formats.HasFlag(format)) return;
        var (start, end) = selection;
        var isOn = !IsActive(format);
        switch (format)
        {
            case CfRichTextTools.Bold: Set(style => style with { IsBold = isOn }); break;
            case CfRichTextTools.Italic: Set(style => style with { IsItalic = isOn }); break;
            case CfRichTextTools.Code: Set(style => style with { IsCode = isOn }); break;
            case CfRichTextTools.Link: toolbar.EditLink(); break;
            case CfRichTextTools.BulletList: Commit(text.SetKind(start, end, isOn ? RichTextKind.Bullet : RichTextKind.Paragraph), start, end); break;
            case CfRichTextTools.NumberedList: Commit(text.SetKind(start, end, isOn ? RichTextKind.Number : RichTextKind.Paragraph), start, end); break;
        }

        void Set(Func<RichTextStyle, RichTextStyle> change)
        {
            if (start < end)
            {
                Commit(text.Map(start, end, change), start, end);
                return;
            }
            pending = change(NextStyle);
            Notify(false);
        }
    }

    /// <summary>Makes the selected lines headings of a level from 1 to 6. 0 makes them paragraphs.</summary>
    public void SetHeading(int level)
    {
        if (!Formats.HasFlag(CfRichTextTools.Headings)) return;
        var kind = level is >= 1 and <= 6 ? RichTextKind.Heading : RichTextKind.Paragraph;
        Commit(text.SetKind(selection.Start, selection.End, kind, kind == RichTextKind.Heading ? level : 0), selection.Start, selection.End);
    }

    /// <summary>
    /// Sets the address of the selected text or of the link at the cursor. Without a text, the address is the text too. null removes the
    /// link.
    /// </summary>
    public void SetLink(string? url)
    {
        var (start, end) = selection;
        if (text.LinkAt(start, end) is { } link) (start, end) = (link.Start, link.End);
        if (url is null) Commit(text.Map(start, end, style => style with { Link = null }), selection.Start, selection.End);
        else if (start < end) Commit(text.Map(start, end, style => style with { Link = url }), end, end);
        else Commit(text.Replace(start, end, url, NextStyle with { Link = url }), start + url.Length, start + url.Length);
    }

    /// <summary>The address of the link at the cursor or of the selected text.</summary>
    public string? LinkUrl => text.LinkAt(selection.Start, selection.End)?.Url;

    /// <summary>Puts Markdown in place of the selected text, or at the cursor. A person can undo it.</summary>
    public void Insert(string markdown)
    {
        var (next, end) = text.Replace(selection.Start, selection.End, Allowed(RichText.Parse(markdown)));
        Commit(next, end, end);
    }

    /// <summary>Selects characters of <see cref="Text"/>.</summary>
    public void Select(int start, int length)
    {
        selection = (Math.Clamp(start, 0, text.Text.Length), Math.Clamp(start + length, 0, text.Text.Length));
        pending = null;
        input.TextDocument.Selection.SetRange(selection.Start, selection.End);
        Notify(false);
    }

    /// <summary>Takes back the last change.</summary>
    public void Undo() => Travel(undo, redo);

    /// <summary>Makes the change again that <see cref="Undo"/> took back.</summary>
    public void Redo() => Travel(redo, undo);

    void Travel(List<State> from, List<State> to)
    {
        if (from.Count == 0) return;
        to.Add(new(text, selection.Start, selection.End));
        var (next, start, end) = from[^1];
        from.RemoveAt(from.Count - 1);
        (text, pending, last) = (next, null, default);
        Draw(start, end);
        Notify(true);
    }

    /// <summary>A key in the text.</summary>
    internal bool OnKey(VirtualKey key, bool isControl, bool isShift, bool isAlt)
    {
        // Ctrl+Alt writes characters on some keyboards.
        if (isAlt) return false;
        if (isControl)
        {
            CfRichTextTools? format = (key, isShift) switch
            {
                (VirtualKey.B, false) => CfRichTextTools.Bold,
                (VirtualKey.I, false) => CfRichTextTools.Italic,
                (VirtualKey.E, false) => CfRichTextTools.Code,
                (VirtualKey.K, false) => CfRichTextTools.Link,
                (VirtualKey.Number7, true) => CfRichTextTools.NumberedList,
                (VirtualKey.Number8, true) => CfRichTextTools.BulletList,
                _ => null,
            };
            if (format is { } known)
            {
                if (!IsLocked) Toggle(known);
                return true;
            }
            switch (key)
            {
                case VirtualKey.Z or VirtualKey.Y:
                    if (IsLocked) return true;
                    if (key == VirtualKey.Y || isShift) Redo();
                    else Undo();
                    return true;
                // The control would change the alignment and the space of the line.
                case VirtualKey.L or VirtualKey.R or VirtualKey.J or VirtualKey.Number1 or VirtualKey.Number2 or VirtualKey.Number5:
                    return true;
            }
            return false;
        }
        if (IsLocked) return false;
        var (start, end) = selection;
        var (index, offset) = text.Locate(start);
        var line = text.Lines[index];
        switch (key)
        {
            case VirtualKey.Back when start == end && offset == 0 && line.Kind != RichTextKind.Paragraph:
            case VirtualKey.Enter when start == end && line.IsList && line.Text.Length == 0:
                Commit(text.SetKind(start, end, RichTextKind.Paragraph), start, end);
                return true;
            case VirtualKey.Enter:
                if (MaxLength == 0 || text.Text.Length - (end - start) < MaxLength) Commit(text.Replace(start, end, "\r", default), start + 1, start + 1);
                return true;
        }
        return false;
    }

    /// <summary>A person wrote or deleted text in the control.</summary>
    void OnTextChanging()
    {
        var now = Shown();
        // The change of a format or of the editor itself also comes here.
        if (now == text.Text) return;
        var cursor = input.TextDocument.Selection.EndPosition;
        var (start, removed, added) = RichText.Diff(text.Text, now, cursor);
        var style = pending ?? text.StyleFor(start, start + removed);
        Remember(added.Length > 0 ? Change.Typed : Change.Deleted, start, start + added.Length, added);
        text = text.Replace(start, start + removed, added, style);
        selection = (cursor, cursor);
        pending = null;
        if (!isComposing)
        {
            if (added == " ") StartBlock();
            Draw(selection.Start, selection.End);
        }
        Notify(true);
    }

    /// <summary>Makes a heading or a list from its sign. Undo gives the sign back.</summary>
    void StartBlock()
    {
        var (index, offset) = text.Locate(selection.Start);
        var line = text.Lines[index];
        if (line.Kind != RichTextKind.Paragraph || RichText.KindOf(line.Text[..offset]) is not { } own || !Formats.HasFlag(FormatOf(own.Kind))) return;
        var start = text.StartOf(index);
        Remember(Change.Command, 0, 0, "");
        text = text.Replace(start, start + offset, "", default);
        text = text.SetKind(start, start, own.Kind, own.Level);
        selection = (start, start);
    }

    static CfRichTextTools FormatOf(RichTextKind kind) => kind switch
    {
        RichTextKind.Heading => CfRichTextTools.Headings,
        RichTextKind.Bullet => CfRichTextTools.BulletList,
        RichTextKind.Number => CfRichTextTools.NumberedList,
        _ => CfRichTextTools.None,
    };

    /// <summary>The same text without the formats that the editor does not have.</summary>
    RichText Allowed(RichText source)
    {
        if ((Formats | CfRichTextTools.Undo | CfRichTextTools.Redo) == CfRichTextTools.All) return source;
        return new(source.Lines.Select(line => new RichTextLine(
            line.Text,
            line.Runs.Select(run => run with
            {
                Style = new(
                    run.Style.IsBold && Formats.HasFlag(CfRichTextTools.Bold), run.Style.IsItalic && Formats.HasFlag(CfRichTextTools.Italic),
                    run.Style.IsCode && Formats.HasFlag(CfRichTextTools.Code), Formats.HasFlag(CfRichTextTools.Link) ? run.Style.Link : null),
            }),
            Formats.HasFlag(FormatOf(line.Kind)) ? line.Kind : RichTextKind.Paragraph,
            Formats.HasFlag(FormatOf(line.Kind)) ? line.Level : 0)).ToArray());
    }

    async Task Paste(DataPackageView data)
    {
        if (IsLocked || !data.Contains(StandardDataFormats.Text)) return;
        string pasted;
        try
        {
            pasted = await data.GetTextAsync();
        }
        catch (Exception)
        {
            // The application with the text can close or deny it.
            return;
        }
        PasteText(pasted);
    }

    internal void PasteText(string pasted)
    {
        var (start, end) = selection;
        var style = text.StyleFor(start, end);
        if (ReadsPastedMarkdown && !style.IsCode && RichText.Parse(pasted) is var parsed
            && Allowed(parsed) is var own && own.Lines.Any(line => line.Kind != RichTextKind.Paragraph || line.Runs.Any(run => run.Style != default))
            && (MaxLength == 0 || text.Text.Length - (end - start) + own.Text.Length <= MaxLength))
        {
            var (next, after) = text.Replace(start, end, own);
            Commit(next, after, after);
            return;
        }
        // An empty line in Markdown is only the end of a paragraph.
        pasted = LineEnds.Replace(pasted, "\r").TrimEnd('\r');
        if (MaxLength > 0) pasted = pasted[..Math.Clamp(MaxLength - text.Text.Length + end - start, 0, pasted.Length)];
        if (pasted.Length > 0) Commit(text.Replace(start, end, pasted, pending ?? style), start + pasted.Length, start + pasted.Length);
    }

    [GeneratedRegex(@"[\r\n\v\u2028\u2029]+")]
    private static partial Regex LineEnds { get; }

    void Commit(RichText next, int start, int end)
    {
        Remember(Change.Command, 0, 0, "");
        (text, pending) = (next, null);
        Draw(start, end);
        Notify(true);
    }

    /// <summary>Keeps the text before a change. The letters of a word are one change.</summary>
    void Remember(Change kind, int position, int end, string added)
    {
        redo.Clear();
        var now = Environment.TickCount64;
        var continues = kind != Change.Command && kind == last.Kind && now - last.Time < 2000 && !added.Contains('\r')
            && (kind == Change.Typed ? position == last.Position && !added.StartsWith(' ') : Math.Abs(position - last.Position) <= 1);
        last = (kind, kind == Change.Typed ? end : position, now);
        if (continues && undo.Count > 0) return;
        undo.Add(new(text, selection.Start, selection.End));
        if (undo.Count > historyLength) undo.RemoveAt(0);
    }

    void OnSelectionChanged()
    {
        var own = input.TextDocument.Selection;
        // While a person writes, the text of the control can be newer.
        if ((own.StartPosition, own.EndPosition) == selection || Shown() != text.Text) return;
        selection = (own.StartPosition, own.EndPosition);
        (pending, last) = (null, default);
        Notify(false);
    }

    /// <summary>The application set the value.</summary>
    void Read()
    {
        var value = (string)GetValue(ValueProperty);
        if (value == markdown) return;
        (text, markdown, pending, last) = (Allowed(RichText.Parse(value)), value, null, default);
        (isChanged, hasNews) = (false, false);
        undo.Clear();
        redo.Clear();
        Draw(0, 0);
        Update();
    }

    void Restrict()
    {
        text = Allowed(text);
        Draw();
        Update();
    }

    /// <summary>Sets the value after a change. A long text does not need it for each letter.</summary>
    void Write()
    {
        if (!isChanged) return;
        isChanged = false;
        markdown = text.ToMarkdown();
        if ((string)GetValue(ValueProperty) != markdown) SetValue(ValueProperty, markdown);
    }

    /// <summary>
    /// Tells the application and updates the tools. TextChanging comes at a time when the elements of the window cannot change, so
    /// this waits.
    /// </summary>
    void Notify(bool hasChanged)
    {
        isChanged |= hasChanged;
        hasNews |= hasChanged;
        if (isWaiting) return;
        isWaiting = true;
        DispatcherQueue.TryEnqueue(() =>
        {
            isWaiting = false;
            var isNew = hasNews;
            hasNews = false;
            Write();
            Update();
            if (isNew) ValueChanged?.Invoke(this, markdown);
            StateChanged?.Invoke(this, EventArgs.Empty);
        });
    }

    void Set<T>(ref T field, T value)
    {
        field = value;
        Update();
    }

    void Update()
    {
        if (toolbar is null) return;
        toolbar.Update();
        input.IsReadOnly = IsReadOnly;
        input.MaxLength = MaxLength;
        // The sign of a list is at the place of the placeholder.
        input.PlaceholderText = text.Lines[0].Kind == RichTextKind.Paragraph ? PlaceholderText : "";
        input.Opacity = IsEnabled ? 1 : 0.7;
        counter.Visibility = MaxLength > 0 ? Visibility.Visible : Visibility.Collapsed;
        var count = $"{text.Text.Length}/{MaxLength}";
        if (counter.Text == count) return;
        counter.Text = count;
        pause.Stop();
        if (MaxLength > 0 && MaxLength - text.Text.Length <= MaxLength / 10) pause.Start();
    }

    void UpdateSize()
    {
        var size = GetValue(Cf.SizeProperty) as CfSize? ?? CfSize.Md;
        var font = size switch { CfSize.Sm or CfSize.Xs => "CfFontSm", CfSize.Lg => "CfFontLg", _ => "CfFontMd" };
        input.SetResource(FontSizeProperty, font);
        this.SetResource(baseSizeProperty, font);
        input.SetResource(PaddingProperty, size == CfSize.Lg ? "CfSpace4" : "CfSpace3", space => size is CfSize.Sm or CfSize.Xs
            ? new Thickness((double)space, (double)space * 2 / 3, (double)space, (double)space * 2 / 3)
            : new Thickness((double)space));
        var height = size switch { CfSize.Sm or CfSize.Xs => 96, CfSize.Lg => 224, _ => 160 };
        if (MinTextHeight > 0)
        {
            input.ClearResource(MinHeightProperty);
            input.MinHeight = MinTextHeight;
        }
        else
        {
            input.SetResource(MinHeightProperty, "CfDensityScale", scale => (double)scale * height);
        }
        CfTemplate.SetTextMaxHeight(input, MaxTextHeight);
    }

    /// <summary>The text of the control. It has one more line end.</summary>
    string Shown()
    {
        input.TextDocument.GetText(TextGetOptions.None, out var shown);
        return (shown.EndsWith('\r') ? shown[..^1] : shown).Replace('\v', '\r').Replace('\n', '\r');
    }

    /// <summary>Draws all lines again after a change of the colors or the sizes.</summary>
    void Draw()
    {
        drawn = null;
        Draw(selection.Start, selection.End);
    }

    /// <summary>Brings the text, the look of the lines that changed, and the selection to the control.</summary>
    void Draw(int start, int end)
    {
        if (input is null) return;
        selection = (start, end);
        var view = input.TextDocument;
        // The text of a control for reading cannot change.
        var isReadOnly = input.IsReadOnly;
        input.IsReadOnly = false;
        view.BatchDisplayUpdates();
        try
        {
            var shown = Shown();
            if (shown != text.Text)
            {
                var (from, removed, added) = RichText.Diff(shown, text.Text, end);
                view.GetRange(from, from + removed).SetText(TextSetOptions.None, added);
            }
            var (first, count) = (0, text.Lines.Count);
            if (drawn is not null)
            {
                var (old, lines) = (drawn.Lines, text.Lines);
                var shortest = Math.Min(old.Count, lines.Count);
                while (first < shortest && old[first] == lines[first]) first++;
                var same = 0;
                while (same < shortest - first && old[^(same + 1)] == lines[^(same + 1)]) same++;
                // The space over a line belongs to its neighbor too.
                count = Math.Min(lines.Count, lines.Count - same + 1);
                first = Math.Max(0, first - 1);
            }
            var look = new RichTextLook(this, view.GetDefaultCharacterFormat().Name, (double)GetValue(baseSizeProperty));
            var position = text.StartOf(first);
            for (var index = first; index < count; index++)
            {
                look.Draw(view, position, index == 0 ? null : text.Lines[index - 1], text.Lines[index]);
                position += text.Lines[index].Text.Length + 1;
            }
            drawn = text;
            if ((view.Selection.StartPosition, view.Selection.EndPosition) != (start, end)) view.Selection.SetRange(start, end);
        }
        finally
        {
            view.ApplyDisplayUpdates();
            input.IsReadOnly = isReadOnly;
        }
    }
}

/// <summary>The sizes and the colors of the lines. A document counts in points, and a point is 4/3 pixels.</summary>
sealed class RichTextLook
{
    // Windows 10 does not have Cascadia Mono.
    static readonly string mono = Environment.OSVersion.Version.Build >= 22000 ? "Cascadia Mono" : "Consolas";

    readonly CfRichTextEditor owner;
    readonly string font;
    readonly double size;
    readonly Windows.UI.Color textColor, strong, muted, accent, codeColor;

    public RichTextLook(CfRichTextEditor owner, string font, double size)
    {
        (this.owner, this.font, this.size) = (owner, font, size);
        (textColor, strong, muted, accent, codeColor) = (Color("Text"), Color("TextStrong"), Color("TextMuted"), Color("Accent"), Color("SurfaceMuted"));
    }

    static float Points(double pixels) => (float)(pixels * 0.75);

    Windows.UI.Color Color(string name) => ((SolidColorBrush)CfResources.Find(owner, $"Cf{name}Brush")).Color;

    double SizeOf(RichTextLine line) => line.Level switch
    {
        0 => size,
        1 => CfResources.Number(owner, "CfFont3xl"),
        2 => CfResources.Number(owner, "CfFont2xl"),
        3 => CfResources.Number(owner, "CfFontXl"),
        4 => CfResources.Number(owner, "CfFontLg"),
        5 => CfResources.Number(owner, "CfFontMd"),
        _ => CfResources.Number(owner, "CfFontSm"),
    };

    /// <summary>The space between two lines is the larger one of the two, as in CfProse.</summary>
    double Space(RichTextLine before, RichTextLine line)
    {
        if (before.IsList && before.Kind == line.Kind) return size * 0.375;
        return Math.Max(before.Level > 0 ? SizeOf(before) * 0.5 : size, line.Level > 0 ? SizeOf(line) * 1.5 : size);
    }

    public void Draw(RichEditTextDocument view, int position, RichTextLine? before, RichTextLine line)
    {
        // The end of the line has a format too, and an empty line has only that.
        var range = view.GetRange(position, position + line.Text.Length + 1);
        var paragraph = range.ParagraphFormat;
        var own = SizeOf(line);
        paragraph.SetLineSpacing(LineSpacingRule.Exactly, Points(own * (line.Level > 0 ? 1.35 : 1.75)));
        paragraph.SpaceBefore = before is null ? 0 : Points(Space(before, line));
        paragraph.SpaceAfter = 0;
        var indent = line.IsList ? Points(size * 1.625) : 0;
        paragraph.ListType = line.Kind switch
        {
            RichTextKind.Bullet => MarkerType.Bullet,
            RichTextKind.Number => MarkerType.Arabic,
            _ => MarkerType.None,
        };
        if (line.IsList)
        {
            paragraph.ListStyle = line.Kind == RichTextKind.Number ? MarkerStyle.Period : MarkerStyle.Plain;
            paragraph.ListAlignment = MarkerAlignment.Left;
            paragraph.ListStart = 1;
            paragraph.ListTab = indent;
        }
        paragraph.SetIndents(-indent, indent, 0);

        Apply(range, own, line, default);
        // The end of the line gives the sign of a list its color.
        if (line.IsList) view.GetRange(position + line.Text.Length, position + line.Text.Length + 1).CharacterFormat.ForegroundColor = muted;
        foreach (var (text, style) in line.Parts())
        {
            if (style != default) Apply(view.GetRange(position, position + text.Length), own, line, style);
            position += text.Length;
        }
    }

    void Apply(ITextRange range, double own, RichTextLine line, RichTextStyle style)
    {
        var format = range.CharacterFormat;
        format.Name = style.IsCode ? mono : font;
        format.Size = Points(style.IsCode ? own * 0.875 : own);
        format.Weight = style.IsBold || line.Level > 0 ? FontWeights.SemiBold.Weight : FontWeights.Normal.Weight;
        format.Italic = style.IsItalic ? FormatEffect.On : FormatEffect.Off;
        format.Underline = style.Link is null ? UnderlineType.None : UnderlineType.Single;
        format.ForegroundColor = style.Link is not null ? accent : line.Level switch { 0 => textColor, 6 => muted, _ => strong };
        format.BackgroundColor = style.IsCode ? codeColor : TextConstants.AutoColor;
    }
}
