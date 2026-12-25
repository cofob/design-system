using Microsoft.UI.Input;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Windows.ApplicationModel.DataTransfer;
using Windows.System;
using Windows.UI.Core;

namespace Cofob.DesignSystem;

/// <summary>A name or a command that a <see cref="CfMessageComposer"/> can insert.</summary>
/// <param name="Id">The key of the item.</param>
/// <param name="Label">The text in the list.</param>
/// <param name="Description">A second text in the list.</param>
/// <param name="Text">The text for the message. Without it, the message gets the sign and the label.</param>
public sealed partial record CfSuggestion(string Id, string Label, string Description = "", string? Text = null);

/// <summary>A list that opens while a person writes a word that starts with a sign.</summary>
/// <param name="Sign">The start of the word, such as @.</param>
/// <param name="Label">The name of the list for assistive technology.</param>
/// <param name="Search">Finds the items for the word without the sign.</param>
public sealed partial record CfSuggestions(
    string Sign, string Label, Func<string, CancellationToken, Task<IReadOnlyList<CfSuggestion>>> Search);

/// <summary>
/// A field and a button to send a message. Enter sends it, and Shift+Enter starts a new line. The field gets higher with the
/// text.
/// </summary>
public sealed partial class CfMessageComposer : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfMessageComposer), new(value, (target, _) => ((CfMessageComposer)target).Update()));

    /// <summary>The text.</summary>
    public static readonly DependencyProperty ValueProperty = Register(nameof(Value), typeof(string), "");

    /// <summary>The message is on its way. A person can read the text, but not change it.</summary>
    public static readonly DependencyProperty IsPendingProperty = Register(nameof(IsPending), typeof(bool), false);

    /// <summary>Also sends a message without text, for example one that has only attachments.</summary>
    public static readonly DependencyProperty AllowsEmptyProperty = Register(nameof(AllowsEmpty), typeof(bool), false);

    /// <summary>The name of the field. It is also the placeholder.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Message");

    /// <summary>Another placeholder.</summary>
    public static readonly DependencyProperty PlaceholderTextProperty = Register(nameof(PlaceholderText), typeof(string), "");

    /// <summary>The name of the button.</summary>
    public static readonly DependencyProperty SendLabelProperty = Register(nameof(SendLabel), typeof(string), "Send");

    /// <summary>The error under the field.</summary>
    public static readonly DependencyProperty ErrorProperty = Register(nameof(Error), typeof(string), "");

    /// <summary>The content over the text, such as a CfMessageQuote or a CfAttachmentList.</summary>
    public static readonly DependencyProperty HeaderProperty = Register(nameof(Header), typeof(object), null);

    /// <summary>The buttons before the send button.</summary>
    public static readonly DependencyProperty ActionsProperty = Register(nameof(Actions), typeof(object), null);

    /// <summary>The largest number of characters. 0 is no limit.</summary>
    public static readonly DependencyProperty MaxLengthProperty = Register(nameof(MaxLength), typeof(int), 0);

    /// <summary>
    /// Ctrl+B, Ctrl+I, Ctrl+Shift+X, and Ctrl+Shift+M add the marks of Markdown for bold, italic, strikethrough, and code.
    /// </summary>
    public static readonly DependencyProperty HasFormattingProperty = Register(nameof(HasFormatting), typeof(bool), false);

    EventHandler<IReadOnlyList<CfUploadFile>>? filesReceived;
    TextBox? input;
    ListView? list;
    Popup? popup;
    bool isSending, isComposing, isDragging;
    CancellationTokenSource? request;
    CfSuggestion[] found = [];
    bool hadFocus;
    (string Key, int Start, string Sign)? word;

    /// <summary>Creates the field.</summary>
    public CfMessageComposer()
    {
        DefaultStyleKey = typeof(CfMessageComposer);
        IsEnabledChanged += (_, _) => Update();
        DragOver += (_, args) =>
        {
            if (!CanReceive(args.DataView)) return;
            args.AcceptedOperation = DataPackageOperation.Copy;
            ShowDragging(true);
        };
        DragLeave += (_, _) => ShowDragging(false);
        Drop += async (_, args) =>
        {
            ShowDragging(false);
            if (CanReceive(args.DataView)) Receive(await CfUploadFile.ReadAsync(args.DataView));
        };
        Unloaded += (_, _) => CloseSuggestions();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Value { get => (string)GetValue(ValueProperty); set => SetValue(ValueProperty, value); }
    public bool IsPending { get => (bool)GetValue(IsPendingProperty); set => SetValue(IsPendingProperty, value); }
    public bool AllowsEmpty { get => (bool)GetValue(AllowsEmptyProperty); set => SetValue(AllowsEmptyProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string PlaceholderText { get => (string)GetValue(PlaceholderTextProperty); set => SetValue(PlaceholderTextProperty, value); }
    public string SendLabel { get => (string)GetValue(SendLabelProperty); set => SetValue(SendLabelProperty, value); }
    public string Error { get => (string)GetValue(ErrorProperty); set => SetValue(ErrorProperty, value); }
    public object? Header { get => GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }
    public object? Actions { get => GetValue(ActionsProperty); set => SetValue(ActionsProperty, value); }
    public int MaxLength { get => (int)GetValue(MaxLengthProperty); set => SetValue(MaxLengthProperty, value); }
    public bool HasFormatting { get => (bool)GetValue(HasFormattingProperty); set => SetValue(HasFormattingProperty, value); }
#pragma warning restore CS1591

    /// <summary>
    /// Sends the text without the spaces around it. The field is empty after that. If the result is false, the text stays. The
    /// button shows the progress until the task is ready.
    /// </summary>
    public Func<string, Task<bool>>? Send { get; set; }

    /// <summary>The error if <see cref="Send"/> throws. The text stays.</summary>
    public Func<Exception, string> FormatError { get; set; } = _ => "The message was not sent.";

    /// <summary>The lists that open while a person writes.</summary>
    public IReadOnlyList<CfSuggestions>? Suggestions { get; set; }

    /// <summary>The announcement of the number of suggestions.</summary>
    public Func<int, string> ResultsLabel { get; set; } = count => count == 1 ? "1 suggestion" : $"{count} suggestions";

    /// <summary>A person changed the text, or the message is sent.</summary>
    public event EventHandler<string>? ValueChanged;

    /// <summary>A person pasted or dropped files. Without a listener the field takes no files.</summary>
    public event EventHandler<IReadOnlyList<CfUploadFile>>? FilesReceived
    {
        add
        {
            filesReceived += value;
            AllowDrop = true;
        }
        remove
        {
            filesReceived -= value;
            AllowDrop = filesReceived is not null;
        }
    }

    bool IsBusy => IsPending || isSending;

    bool CanSend => IsEnabled && !IsBusy && (AllowsEmpty || Value.Trim().Length > 0);

    /// <summary>The suggestion that Enter inserts, or null if there is no list.</summary>
    internal CfSuggestion? ActiveSuggestion => popup?.IsOpen == true && list!.SelectedIndex >= 0 ? found[list.SelectedIndex] : null;

    /// <summary>Moves the focus to the text.</summary>
    public bool FocusInput() => input?.Focus(FocusState.Programmatic) == true;

    /// <summary>Writes a text at the cursor or in place of the selection.</summary>
    public void InsertText(string text)
    {
        if (input is null)
        {
            Value += text;
            return;
        }
        // Before the first focus, the cursor of a TextBox is at the start.
        if (!hadFocus) input.Select(input.Text.Length, 0);
        hadFocus = true;
        FocusInput();
        Replace(input.SelectionStart, input.SelectionLength, text, text.Length, 0);
        // The list opens for a sign that a button writes.
        Suggest();
    }

    /// <summary>
    /// Adds the marks of Markdown, such as **, around the selection, or removes them. The person can undo it. Use it for a menu
    /// with the same commands as the shortcuts of <see cref="HasFormatting"/>.
    /// </summary>
    public void ToggleTextMark(string mark)
    {
        if (input is null || input.IsReadOnly) return;
        if (!hadFocus) input.Select(input.Text.Length, 0);
        // GotFocus comes later, or not at all in a window that is not active, and the next call must keep this selection.
        hadFocus = true;
        FocusInput();
        var (start, length, text, inset) = CfTextMarks.Toggle(input.Text, input.SelectionStart, input.SelectionLength, mark);
        Replace(start, length, text, inset, text.Length - 2 * inset);
    }

    /// <summary>SelectedText keeps the undo history. A change of the whole text does not.</summary>
    void Replace(int start, int length, string text, int selection, int selectionLength)
    {
        input!.Select(start, length);
        input.SelectedText = text;
        input.Select(start + selection, selectionLength);
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        input = (TextBox)GetTemplateChild("Input");
        list = (ListView)GetTemplateChild("List");
        popup = (Popup)GetTemplateChild("Popup");
        input.Text = Value;
        input.Select(input.Text.Length, 0);
        input.GotFocus += (_, _) => hadFocus = true;
        input.TextChanging += (_, _) =>
        {
            var text = CfTextMarks.Lines(input.Text);
            if (text == CfTextMarks.Lines(Value)) return;
            Value = text;
            ValueChanged?.Invoke(this, text);
        };
        input.SelectionChanged += (_, _) =>
        {
            if (input.FocusState != FocusState.Unfocused) Suggest();
        };
        input.LostFocus += (_, _) => CloseSuggestions();
        input.TextCompositionStarted += (_, _) => isComposing = true;
        input.TextCompositionEnded += (_, _) => isComposing = false;
        input.PreviewKeyDown += (_, args) =>
        {
            if (!isComposing) args.Handled = OnKey(args.Key, IsDown(VirtualKey.Control), IsDown(VirtualKey.Shift), IsDown(VirtualKey.Menu));
        };
        input.Paste += async (_, args) =>
        {
            var data = Clipboard.GetContent();
            if (!CanReceive(data)) return;
            args.Handled = true;
            Receive(await CfUploadFile.ReadAsync(data));
        };
        AutomationProperties.GetDescribedBy(input).Add(GetTemplateChild("Message"));
        input.GotFocus += (_, _) => ShowFocus();
        input.LostFocus += (_, _) => ShowFocus();
        ((Button)GetTemplateChild("SendButton")).Click += (_, _) => StartSending();
        list.ItemClick += (_, args) => Choose(list.Items.IndexOf(args.ClickedItem));
        // The text keeps the focus.
        list.ContainerContentChanging += (_, args) =>
        {
            args.ItemContainer.AllowFocusOnInteraction = false;
            AutomationProperties.SetName(args.ItemContainer, $"{args.Item}");
        };
        Update();
        ShowFocus();
        ShowDragging(false);

        static bool IsDown(VirtualKey key) => InputKeyboardSource.GetKeyStateForCurrentThread(key).HasFlag(CoreVirtualKeyStates.Down);
    }

    internal bool OnKey(VirtualKey key, bool isControl, bool isShift, bool isAlt)
    {
        if (ActiveSuggestion is not null && !isControl && !isShift && !isAlt)
        {
            switch (key)
            {
                case VirtualKey.Down: Activate((list!.SelectedIndex + 1) % found.Length); return true;
                case VirtualKey.Up: Activate((list!.SelectedIndex - 1 + found.Length) % found.Length); return true;
                case VirtualKey.Enter or VirtualKey.Tab: Choose(list!.SelectedIndex); return true;
                case VirtualKey.Escape: HideSuggestions(); return true;
            }
        }
        if (HasFormatting && isControl && !isAlt && CfTextMarks.Find(key, isShift) is { } mark && !input!.IsReadOnly)
        {
            ToggleTextMark(mark);
            return true;
        }
        if (key != VirtualKey.Enter || isShift || isControl || isAlt) return false;
        StartSending();
        return true;
    }

    async void StartSending()
    {
        if (!CanSend) return;
        var focused = ((Control)GetTemplateChild("SendButton")).FocusState != FocusState.Unfocused;
        isSending = true;
        Error = "";
        // The next message starts in the field, and the button without a text cannot have the focus.
        if (focused) FocusInput();
        Update();
        var isSent = false;
        try
        {
            isSent = Send is null || await Send(Value.Trim());
        }
        catch (Exception exception)
        {
            // Every failure of the application's request stays at the field.
            Error = FormatError(exception);
        }
        isSending = false;
        if (isSent && Value.Length > 0)
        {
            Value = "";
            ValueChanged?.Invoke(this, "");
        }
        Update();
    }

    void Update()
    {
        if (input is null) return;
        if (CfTextMarks.Lines(input.Text) != CfTextMarks.Lines(Value))
        {
            input.Text = Value;
            input.Select(input.Text.Length, 0);
        }
        input.PlaceholderText = PlaceholderText.Length > 0 ? PlaceholderText : Label;
        input.MaxLength = MaxLength;
        input.IsReadOnly = IsBusy;
        AutomationProperties.SetName(input, Label);
        AutomationProperties.SetIsDataValidForForm(input, Error.Length == 0);
        var button = (Button)GetTemplateChild("SendButton");
        AutomationProperties.SetName(button, SendLabel);
        ToolTipService.SetToolTip(button, SendLabel);
        Cf.SetIsLoading(button, IsBusy);
        button.IsEnabled = IsBusy || CanSend;
        ((CfFieldMessage)GetTemplateChild("Message")).Error = Error;
        Fill("HeaderContent", Header);
        Fill("ActionsContent", Actions);
        var box = (Border)GetTemplateChild("Box");
        box.SetBrush(Border.BorderBrushProperty, isDragging ? CfColor.Accent : Error.Length > 0 ? CfColor.Danger : CfColor.BorderStrong);
        box.SetBrush(Border.BackgroundProperty, isDragging ? CfColor.AccentSoft : IsEnabled ? CfColor.SurfaceRaised : CfColor.SurfaceMuted);
        input.Opacity = IsEnabled ? 1 : 0.7;

        void Fill(string part, object? content)
        {
            var presenter = (ContentPresenter)GetTemplateChild(part);
            presenter.Content = content;
            presenter.Visibility = content is null ? Visibility.Collapsed : Visibility.Visible;
        }
    }

    void ShowFocus() => ((UIElement)GetTemplateChild("FocusRing")).Opacity = input!.FocusState != FocusState.Unfocused ? 1 : 0;

    bool CanReceive(DataPackageView data) => IsEnabled && !IsBusy && filesReceived is not null && data.Contains(StandardDataFormats.StorageItems);

    internal void Receive(IReadOnlyList<CfUploadFile> files)
    {
        if (files.Count > 0) filesReceived?.Invoke(this, files);
    }

    void ShowDragging(bool value)
    {
        isDragging = value;
        ((UIElement)GetTemplateChild("DropRing")).Opacity = value ? 1 : 0;
        Update();
    }

    /// <summary>Searches the word before the cursor.</summary>
    internal async void Suggest()
    {
        if (Suggestions is not { Count: > 0 } suggestions || input is null) return;
        var next = input.SelectionLength > 0 || input.IsReadOnly ? null
            : CfTextMarks.FindWord(input.Text[..Math.Min(input.SelectionStart, input.Text.Length)], suggestions.Select(own => own.Sign));
        var key = next is { } own ? $"{own.Start} {own.Sign}{own.Query}" : null;
        // Escape closes the list until the word changes.
        if (key == word?.Key) return;
        request?.Cancel();
        if (next is not { } current)
        {
            word = null;
            HideSuggestions();
            return;
        }
        word = (key!, current.Start, current.Sign);
        var source = suggestions.First(item => item.Sign == current.Sign);
        var token = (request = new()).Token;
        IReadOnlyList<CfSuggestion> items;
        try
        {
            items = await source.Search(current.Query, token);
        }
        catch (Exception)
        {
            // A search that fails has no suggestions.
            items = Array.Empty<CfSuggestion>();
        }
        if (token.IsCancellationRequested) return;
        if (items.Count == 0)
        {
            HideSuggestions();
            return;
        }
        found = [.. items];
        list!.ItemsSource = found.Select(item => new CfOption { Value = item.Id, Label = item.Label, Description = item.Description }).ToArray();
        AutomationProperties.SetName(list, source.Label);
        list.SelectedIndex = 0;
        popup!.PlacementTarget = (FrameworkElement)GetTemplateChild("Box");
        popup.IsOpen = true;
        CfAnnounce.Say(this, $"{ResultsLabel(found.Length)}, {found[0].Label}", "CfMessageComposer");
    }

    void Activate(int index)
    {
        list!.SelectedIndex = index;
        list.ScrollIntoView(list.SelectedItem);
        CfAnnounce.Say(this, found[index].Label, "CfMessageComposer");
    }

    void Choose(int index)
    {
        if (word is not { } current || index < 0) return;
        var text = (found[index].Text ?? current.Sign + found[index].Label) + " ";
        var end = input!.SelectionStart;
        HideSuggestions();
        Replace(current.Start, end - current.Start, text, text.Length, 0);
    }

    void HideSuggestions() => popup?.IsOpen = false;

    void CloseSuggestions()
    {
        request?.Cancel();
        word = null;
        HideSuggestions();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label);
}
