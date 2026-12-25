using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>A file of a <see cref="CfCodeBlock"/>.</summary>
/// <param name="Name">The name of the file.</param>
/// <param name="Code">The code.</param>
/// <param name="Language">The language for the highlighter.</param>
/// <param name="HighlightLines">The numbers of the marked lines from 1, such as "2,5-7".</param>
public sealed record CfCodeFile(string Name, string Code, string? Language = null, string HighlightLines = "");

/// <summary>
/// Code with a copy button. Long lines scroll to the side. A person can select the text. For a word in a text, use
/// <see cref="CfCode"/>.
/// </summary>
public sealed partial class CfCodeBlock : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfCodeBlock), new(value, (target, _) => ((CfCodeBlock)target).Update()));

    /// <summary>The code.</summary>
    public static readonly DependencyProperty CodeProperty = Register(nameof(Code), typeof(string), "");

    /// <summary>Several files with a tab for each one, in place of <see cref="Code"/>.</summary>
    public static readonly DependencyProperty FilesProperty = Register(nameof(Files), typeof(object), null);

    /// <summary>The language. It is over the code if there is no title.</summary>
    public static readonly DependencyProperty LanguageNameProperty = Register(nameof(LanguageName), typeof(string), "");

    /// <summary>Shows the language.</summary>
    public static readonly DependencyProperty ShowLanguageProperty = Register(nameof(ShowLanguage), typeof(bool), true);

    /// <summary>A text over the code, such as the name of a file.</summary>
    public static readonly DependencyProperty TitleProperty = Register(nameof(Title), typeof(string), "");

    /// <summary>Shows the numbers of the lines.</summary>
    public static readonly DependencyProperty ShowLineNumbersProperty = Register(nameof(ShowLineNumbers), typeof(bool), false);

    /// <summary>The numbers of the marked lines from 1, such as "2,5-7".</summary>
    public static readonly DependencyProperty HighlightLinesProperty = Register(nameof(HighlightLines), typeof(string), "");

    /// <summary>Shows the copy button.</summary>
    public static readonly DependencyProperty IsCopyableProperty = Register(nameof(IsCopyable), typeof(bool), true);

    /// <summary>The label of the button before a copy.</summary>
    public static readonly DependencyProperty CopyLabelProperty = Register(nameof(CopyLabel), typeof(string), "Copy");

    /// <summary>The label of the button after a copy.</summary>
    public static readonly DependencyProperty CopiedLabelProperty = Register(nameof(CopiedLabel), typeof(string), "Copied");

    /// <summary>The label of the button after a failed copy.</summary>
    public static readonly DependencyProperty CopyErrorLabelProperty = Register(nameof(CopyErrorLabel), typeof(string), "Try again");

    /// <summary>The time until the button is ready again.</summary>
    public static readonly DependencyProperty ResetAfterProperty =
        Register(nameof(ResetAfter), typeof(TimeSpan), TimeSpan.FromMilliseconds(1800));

    CfCodeCopyButton? copy;
    CfTabs? files;

    /// <summary>Creates the block.</summary>
    public CfCodeBlock()
    {
        DefaultStyleKey = typeof(CfCodeBlock);
        ActualThemeChanged += (_, _) => Update();
        Loaded += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Code { get => (string)GetValue(CodeProperty); set => SetValue(CodeProperty, value ?? ""); }
    public IReadOnlyList<CfCodeFile>? Files { get => (IReadOnlyList<CfCodeFile>?)GetValue(FilesProperty); set => SetValue(FilesProperty, value); }
    public string LanguageName { get => (string)GetValue(LanguageNameProperty); set => SetValue(LanguageNameProperty, value ?? ""); }
    public bool ShowLanguage { get => (bool)GetValue(ShowLanguageProperty); set => SetValue(ShowLanguageProperty, value); }
    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value ?? ""); }
    public bool ShowLineNumbers { get => (bool)GetValue(ShowLineNumbersProperty); set => SetValue(ShowLineNumbersProperty, value); }
    public string HighlightLines { get => (string)GetValue(HighlightLinesProperty); set => SetValue(HighlightLinesProperty, value ?? ""); }
    public bool IsCopyable { get => (bool)GetValue(IsCopyableProperty); set => SetValue(IsCopyableProperty, value); }
    public string CopyLabel { get => (string)GetValue(CopyLabelProperty); set => SetValue(CopyLabelProperty, value); }
    public string CopiedLabel { get => (string)GetValue(CopiedLabelProperty); set => SetValue(CopiedLabelProperty, value); }
    public string CopyErrorLabel { get => (string)GetValue(CopyErrorLabelProperty); set => SetValue(CopyErrorLabelProperty, value); }
    public TimeSpan ResetAfter { get => (TimeSpan)GetValue(ResetAfterProperty); set => SetValue(ResetAfterProperty, value); }
#pragma warning restore CS1591

    /// <summary>Gives the code its colors. Without it the code has one color.</summary>
    public CfCodeHighlighter? Highlighter
    {
        get;
        set
        {
            field = value;
            Update();
        }
    }

    /// <summary>The visible file.</summary>
    CfCodeFile Current => Files is { Count: > 0 } all
        ? all[Math.Clamp(files?.SelectedIndex ?? 0, 0, all.Count - 1)]
        : new(Title, Code, LanguageName, HighlightLines);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        copy = new();
        ((Border)GetTemplateChild("CopyPlace")).Child = copy;
        files = (CfTabs)GetTemplateChild("Files");
        files.SelectionChanged += (_, _) => UpdateCode();
        CfSideScroll.Attach((ScrollViewer)GetTemplateChild("Scroller"));
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Name());

    new string Name() => AutomationProperties.GetName(this) is { Length: > 0 } own ? own : Title.Length > 0 ? Title : LanguageName.Length > 0 ? $"{LanguageName} code" : "Code";

    void Update()
    {
        if (copy is null || files is null) return;
        var all = Files ?? [];
        var showsLanguage = ShowLanguage && LanguageName.Length > 0 && Title.Length == 0 && all.Count == 0;
        Show("Bar", all.Count > 0 || Title.Length > 0 || showsLanguage || IsCopyable);
        Show("CopyPlace", IsCopyable);
        Show("Files", all.Count > 0);
        Show("TitleText", all.Count == 0 && Title.Length > 0);
        Show("LanguageText", showsLanguage);
        ((TextBlock)GetTemplateChild("TitleText")).Text = Title;
        var language = (TextBlock)GetTemplateChild("LanguageText");
        language.Text = LanguageName.ToUpperInvariant();
        AutomationProperties.SetName(language, LanguageName);
        if (!files.Tabs.Select(tab => tab.Header as string).SequenceEqual(all.Select(file => file.Name)))
        {
            files.Items.Clear();
            foreach (var file in all) files.Items.Add(new CfTab { Header = file.Name, Style = (Style)CfResources.Find(this, "CfCodeFileStyle") });
            files.SelectedIndex = 0;
        }
        AutomationProperties.SetName(files, AutomationProperties.GetName(this) is { Length: > 0 } name ? name : "Files");
        copy.SetLabels(CopyLabel, CopiedLabel, CopyErrorLabel, null, ResetAfter);
        UpdateCode();
    }

    void Show(string part, bool isVisible) => ((FrameworkElement)GetTemplateChild(part)).Visibility = isVisible ? Visibility.Visible : Visibility.Collapsed;

    void UpdateCode()
    {
        if (copy is null) return;
        var file = Current;
        copy.Value = file.Code;
        var text = (RichTextBlock)GetTemplateChild("CodeText");
        var code = file.Code.ReplaceLineEndings("\n");
        var paragraph = new Paragraph();
        CfSyntax.Show(paragraph.Inlines, this, code, Highlighter?.Invoke(code, file.Language is { Length: > 0 } language ? language : null));
        text.Blocks.Clear();
        text.Blocks.Add(paragraph);
        AutomationProperties.SetName((ScrollViewer)GetTemplateChild("Scroller"), Files is { Count: > 0 } ? file.Name : Name());

        var count = code.Count(letter => letter == '\n') + 1;
        var numbers = (TextBlock)GetTemplateChild("Numbers");
        numbers.Visibility = ShowLineNumbers ? Visibility.Visible : Visibility.Collapsed;
        numbers.Text = ShowLineNumbers
            ? string.Join('\n', Enumerable.Range(1, count).Select(line => line.ToString(CultureInfo.InvariantCulture).PadLeft(3))) : "";

        var marks = (Canvas)GetTemplateChild("Marks");
        marks.Children.Clear();
        var height = CfResources.Number(this, "CfCodeBlockLine");
        var top = CfResources.Number(this, "CfSpace4");
        foreach (var line in CfSyntax.Lines(file.HighlightLines).Where(line => line <= count))
        {
            var mark = new Border { Height = height, BorderThickness = new(3, 0, 0, 0) }.SetBrush(Border.BackgroundProperty, CfColor.AccentSoft)
                .SetBrush(Border.BorderBrushProperty, CfColor.Accent);
            mark.SetBinding(WidthProperty, new Microsoft.UI.Xaml.Data.Binding { Source = marks, Path = new("ActualWidth") });
            Canvas.SetTop(mark, top + (line - 1) * height);
            marks.Children.Add(mark);
        }
        // The text can be a part of a pixel higher. With a fixed height, the last line would not be there.
        ((Grid)GetTemplateChild("CodePlace")).MinHeight = count * height + 2 * top;
    }
}

/// <summary>The copy button of a code block.</summary>
sealed partial class CfCodeCopyButton : Button
{
    readonly CfClipboard clipboard;
    string copy = "", copied = "", error = "";
    string? name;
    TimeSpan reset;

    public CfCodeCopyButton()
    {
        clipboard = new(_ =>
        {
            Update();
            CfAnnounce.Say(this, clipboard!.State switch
            {
                CfCopyState.Copied => "Copied to clipboard.",
                CfCopyState.Error => "Could not copy to clipboard.",
                _ => "",
            }, nameof(CfCodeCopyButton));
        });
        Style = (Style)Application.Current.Resources["CfCodeCopyStyle"];
        Click += (_, _) => clipboard.Copy(Value, reset);
        Unloaded += (_, _) => clipboard.Reset();
    }

    public string Value { get; set; } = "";

    /// <param name="copy">Before a copy.</param>
    /// <param name="copied">After a copy.</param>
    /// <param name="error">After a failed copy.</param>
    /// <param name="number">The number of the button, if there are several with the same label.</param>
    /// <param name="reset">The time until the first label is back.</param>
    public void SetLabels(string copy, string copied, string error, int? number, TimeSpan reset)
    {
        (this.copy, this.copied, this.error, this.reset) = (copy, copied, error, reset);
        name = number is null ? null : $" {number}";
        Update();
    }

    void Update()
    {
        var label = clipboard.State switch { CfCopyState.Copied => copied, CfCopyState.Error => error, _ => copy };
        Content = label;
        AutomationProperties.SetName(this, label + name);
        this.SetBrush(ForegroundProperty, clipboard.State switch
        {
            CfCopyState.Copied => CfColor.Success,
            CfCopyState.Error => CfColor.Danger,
            _ => CfColor.Accent,
        });
    }
}

/// <summary>A part that scrolls to the side. It takes the focus only if there is something to scroll.</summary>
static class CfSideScroll
{
    public static void Attach(ScrollViewer scroller)
    {
        scroller.SizeChanged += (_, _) => Update();
        if (scroller.Content is FrameworkElement content) content.SizeChanged += (_, _) => Update();
        scroller.KeyDown += (_, args) =>
        {
            if (!ReferenceEquals(args.OriginalSource, scroller) || args.Key is not (Windows.System.VirtualKey.Left or Windows.System.VirtualKey.Right)) return;
            var step = args.Key == Windows.System.VirtualKey.Right ? 48 : -48;
            args.Handled = scroller.ChangeView(scroller.HorizontalOffset + step, null, null);
        };

        void Update()
        {
            scroller.DispatcherQueue.TryEnqueue(() => scroller.IsTabStop = scroller.ScrollableWidth > 0.5);
        }
    }
}
