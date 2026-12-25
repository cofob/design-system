using System.Collections.ObjectModel;
using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>An option of a <see cref="CfCombobox"/>.</summary>
public sealed partial class CfOption
{
    /// <summary>The value.</summary>
    public string Value { get; set; } = "";

    /// <summary>The text.</summary>
    public string Label { get; set; } = "";

    /// <summary>The text under the label. The search finds it too.</summary>
    public string Description { get; set; } = "";

    /// <summary>The label of the group.</summary>
    public string Group { get; set; } = "";

    /// <summary>A person can select the option.</summary>
    public bool IsEnabled { get; set; } = true;

    /// <summary>The name of the option for assistive technology.</summary>
    public override string ToString() => Description.Length > 0 ? $"{Label}, {Description}" : Label;
}

/// <summary>The options with the same label of a group.</summary>
public sealed partial class CfOptionGroup : List<object>
{
    internal CfOptionGroup(string label, IEnumerable<CfOption> options) : base(options) => Label = label;

    /// <summary>The label.</summary>
    public string Label { get; }

    /// <summary>The header of the list shows this text.</summary>
    public override string ToString() => Label;
}

/// <summary>
/// A field that finds options by their text. It selects one value, or several values as chips. For a short list
/// without a search, use ComboBox.
/// </summary>
[ContentProperty(Name = nameof(Options))]
public sealed partial class CfCombobox : CfEntryField
{
    static DependencyProperty Register(string name, Type type, object? defaultValue, PropertyChangedCallback? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfCombobox), new(defaultValue, changed));

    /// <summary>The value of the selected option. Empty text is no selection.</summary>
    public static readonly DependencyProperty SelectedValueProperty =
        Register(nameof(SelectedValue), typeof(string), "", (target, _) => ((CfCombobox)target).OnValue());

    /// <summary>The values of the selected options if <see cref="IsMultiple"/> is true. A new list changes them.</summary>
    public static readonly DependencyProperty SelectedValuesProperty =
        Register(nameof(SelectedValues), typeof(object), null, (target, _) => ((CfCombobox)target).OnValue());

    /// <summary>A person can select several options.</summary>
    public static readonly DependencyProperty IsMultipleProperty =
        Register(nameof(IsMultiple), typeof(bool), false, (target, _) => ((CfCombobox)target).Render());

    /// <summary>Shows a button that removes the selection.</summary>
    public static readonly DependencyProperty IsClearableProperty =
        Register(nameof(IsClearable), typeof(bool), false, (target, _) => ((CfCombobox)target).UpdateClear());

    /// <summary>The text of the search.</summary>
    public static readonly DependencyProperty TextProperty =
        Register(nameof(Text), typeof(string), "", (target, args) => ((CfCombobox)target).OnText((string)args.NewValue));

    /// <summary>The list is open.</summary>
    public static readonly DependencyProperty IsOpenProperty =
        Register(nameof(IsOpen), typeof(bool), false, (target, _) => ((CfCombobox)target).UpdateList());

    /// <summary>The text of a list without options.</summary>
    public static readonly DependencyProperty NoResultsLabelProperty = Register(nameof(NoResultsLabel), typeof(string), "No results found");

    /// <summary>The name of the button that removes the selection.</summary>
    public static readonly DependencyProperty ClearLabelProperty =
        Register(nameof(ClearLabel), typeof(string), "Clear", (target, _) => ((CfCombobox)target).UpdateClear());

    /// <summary>The text while <see cref="LoadOptions"/> runs.</summary>
    public static readonly DependencyProperty LoadingLabelProperty = Register(nameof(LoadingLabel), typeof(string), "Loading options");

    /// <summary>The text after <see cref="LoadOptions"/> failed.</summary>
    public static readonly DependencyProperty LoadErrorLabelProperty = Register(nameof(LoadErrorLabel), typeof(string), "Could not load the options");

    enum LoadState { Idle, Loading, Loaded, Error }

    readonly List<CfOption> chosen = [];
    IReadOnlyList<CfOption> loaded = [];
    LoadState state;
    CancellationTokenSource? request;
    Popup? popup;
    ListView? list;
    TextBlock? empty;
    Button? clear;
    bool isSilent;

    /// <summary>Creates the field.</summary>
    public CfCombobox()
    {
        DefaultStyleKey = typeof(CfCombobox);
        Options.CollectionChanged += (_, _) =>
        {
            // The options can come later than the value.
            if (!IsMultiple && EntryText.Length == 0) ShowSelection();
            Render();
            UpdateList();
        };
        Unloaded += (_, _) =>
        {
            request?.Cancel();
            IsOpen = false;
        };
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string SelectedValue { get => (string)GetValue(SelectedValueProperty); set => SetValue(SelectedValueProperty, value ?? ""); }
    public IList<string> SelectedValues { get => (IList<string>?)GetValue(SelectedValuesProperty) ?? []; set => SetValue(SelectedValuesProperty, value); }
    public bool IsMultiple { get => (bool)GetValue(IsMultipleProperty); set => SetValue(IsMultipleProperty, value); }
    public bool IsClearable { get => (bool)GetValue(IsClearableProperty); set => SetValue(IsClearableProperty, value); }
    public string Text { get => (string)GetValue(TextProperty); set => SetValue(TextProperty, value ?? ""); }
    public bool IsOpen { get => (bool)GetValue(IsOpenProperty); set => SetValue(IsOpenProperty, value); }
    public string NoResultsLabel { get => (string)GetValue(NoResultsLabelProperty); set => SetValue(NoResultsLabelProperty, value); }
    public string ClearLabel { get => (string)GetValue(ClearLabelProperty); set => SetValue(ClearLabelProperty, value); }
    public string LoadingLabel { get => (string)GetValue(LoadingLabelProperty); set => SetValue(LoadingLabelProperty, value); }
    public string LoadErrorLabel { get => (string)GetValue(LoadErrorLabelProperty); set => SetValue(LoadErrorLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>The options.</summary>
    public ObservableCollection<CfOption> Options { get; } = [];

    /// <summary>Loads the options for a text, for example from a server. A new text cancels the token.</summary>
    public Func<string, CancellationToken, Task<IReadOnlyList<CfOption>>>? LoadOptions { get; set; }

    /// <summary>The announcement of the number of options.</summary>
    public Func<int, string> ResultsLabel { get; set; } = count => count == 1 ? "1 result" : $"{count} results";

    /// <summary>The selection changed.</summary>
    public event EventHandler? SelectionChanged;

    /// <summary>The text of the search changed.</summary>
    public event EventHandler? TextChanged;

    IReadOnlyList<CfOption> Available => LoadOptions is not null && state != LoadState.Idle ? loaded : Options;

    CfOption? Selected => IsMultiple || SelectedValue.Length == 0 ? null : Find(SelectedValue);

    private protected override bool IsEmptyCore => IsMultiple ? SelectedValues.Count == 0 : SelectedValue.Length == 0;
    private protected override IReadOnlyList<string> ChipTexts => IsMultiple ? SelectedValues.Select(LabelOf).ToArray() : [];

    /// <summary>Selected options keep their labels when other options replace them.</summary>
    CfOption? Find(string value) => Available.Concat(Options).Concat(chosen).FirstOrDefault(option => option.Value == value);

    string LabelOf(string value) => Find(value)?.Label ?? value;

    internal bool IsChosen(CfOption option) => IsMultiple ? SelectedValues.Contains(option.Value) : option.Value == SelectedValue;

    /// <summary>The text of the list while it has no options.</summary>
    internal string? EmptyText => empty?.Text;

    /// <summary>The options that fit the text.</summary>
    internal IReadOnlyList<CfOption> Results
    {
        get
        {
            var query = EntryText.Trim();
            if (query.Length == 0 || Selected?.Label == EntryText || Available != Options) return Available;
            var compare = CultureInfo.CurrentCulture.CompareInfo;
            return Available.Where(option => compare.IndexOf($"{option.Label} {option.Description}", query, CompareOptions.IgnoreCase) >= 0).ToArray();
        }
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        popup = (Popup)GetTemplateChild("Popup");
        list = (ListView)GetTemplateChild("List");
        list.Tag = this;
        empty = (TextBlock)GetTemplateChild("Empty");
        clear = (Button)GetTemplateChild("Clear");
        clear.Click += (_, _) => Clear();
        list.ItemClick += (_, args) => Choose((CfOption)args.ClickedItem);
        list.ContainerContentChanging += (_, args) =>
        {
            if (args.Item is not CfOption option) return;
            args.ItemContainer.IsEnabled = option.IsEnabled;
            // The text box keeps the focus.
            args.ItemContainer.AllowFocusOnInteraction = false;
            AutomationProperties.SetName(args.ItemContainer, option.ToString());
        };
        Input!.GotFocus += (_, _) =>
        {
            if (!isSilent && Input.FocusState != FocusState.Unfocused && IsLoaded) Open();
        };
        Input.Tapped += (_, _) => Open();
        SizeChanged += (_, _) => PlaceList();
        AutomationProperties.SetIsPeripheral((DependencyObject)GetTemplateChild("PopupBorder"), true);
        ShowSelection();
        if (Text.Length > 0) EntryText = Text;
        UpdateClear();
        UpdateList();
    }

    void OnText(string value)
    {
        if (EntryText != value) EntryText = value;
        UpdateClear();
        UpdateList();
        TextChanged?.Invoke(this, EventArgs.Empty);
    }

    void SetText(string value)
    {
        EntryText = value;
        Text = value;
    }

    void OnValue()
    {
        if (!IsMultiple) ShowSelection();
        Render();
        UpdateClear();
        UpdateList();
        SelectionChanged?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>The text of a field for one value is the label of its option.</summary>
    void ShowSelection()
    {
        if (!IsMultiple && Selected is { } option) SetText(option.Label);
        else if (!IsMultiple && SelectedValue.Length == 0 && !HasFocus() && Input is not null && Text.Length == 0) SetText("");
    }

    private protected override void Typed()
    {
        Text = EntryText;
        Search(EntryText);
        if (!IsMultiple && EntryText.Length == 0) SelectedValue = "";
        IsOpen = true;
        UpdateList();
        Announce();
    }

    private protected override void Left()
    {
        IsOpen = false;
        if (IsMultiple ? EntryText.Length == 0 : Selected is not { } option || EntryText == option.Label) return;
        SetText(IsMultiple ? "" : Selected!.Label);
        Search("");
    }

    void Open()
    {
        if (IsLocked || IsOpen) return;
        if (state == LoadState.Error) Search(EntryText);
        IsOpen = true;
        UpdateList();
    }

    void Clear()
    {
        var labels = string.Join(", ", ChipTexts);
        SetText("");
        Search("");
        IsOpen = false;
        isSilent = true;
        FocusInput();
        // The event of the focus comes later.
        DispatcherQueue.TryEnqueue(() => isSilent = false);
        if (!IsMultiple) SelectedValue = "";
        else if (SelectedValues.Count > 0)
        {
            SelectedValues = [];
            Say(RemovedLabel(labels));
        }
        UpdateClear();
    }

    private protected override void RemoveAt(int index)
    {
        var label = ChipTexts[index];
        SelectedValues = SelectedValues.Where((_, position) => position != index).ToArray();
        Say(RemovedLabel(label));
    }

    internal void Choose(CfOption option)
    {
        if (!option.IsEnabled) return;
        chosen.RemoveAll(entry => entry.Value == option.Value);
        chosen.Add(option);
        if (!IsMultiple)
        {
            SelectedValue = option.Value;
            SetText(option.Label);
            IsOpen = false;
            return;
        }
        var index = SelectedValues.ToList().IndexOf(option.Value);
        if (index >= 0) RemoveAt(index);
        else
        {
            SelectedValues = SelectedValues.Append(option.Value).ToArray();
            Say(AddedLabel(option.Label));
        }
        // The list shows all options again.
        SetText("");
        Search("");
        UpdateList(option);
    }

    private protected override void OnInputKey(KeyRoutedEventArgs args)
    {
        switch (args.Key)
        {
            case VirtualKey.Down or VirtualKey.Up when !IsLocked:
                args.Handled = true;
                if (IsOpen) Move(args.Key == VirtualKey.Down ? 1 : -1);
                else
                {
                    Open();
                    if (args.Key == VirtualKey.Up && Selected is null) Activate(Enabled().LastOrDefault());
                }
                return;
            case VirtualKey.Home when IsOpen:
                args.Handled = true;
                Activate(Enabled().FirstOrDefault());
                return;
            case VirtualKey.End when IsOpen:
                args.Handled = true;
                Activate(Enabled().LastOrDefault());
                return;
            case VirtualKey.Enter when IsOpen && list?.SelectedItem is CfOption option:
                args.Handled = true;
                Choose(option);
                return;
            case VirtualKey.Enter when IsOpen && state == LoadState.Loading:
                // The person waits for the options and not for the form.
                args.Handled = true;
                return;
            case VirtualKey.Escape when IsOpen:
                args.Handled = true;
                IsOpen = false;
                return;
            case VirtualKey.Tab:
                IsOpen = false;
                return;
        }
        base.OnInputKey(args);
    }

    /// <summary>The options in the order of the list.</summary>
    CfOption[] Enabled() => [.. Grouped().SelectMany(group => group).Cast<CfOption>().Where(option => option.IsEnabled)];

    IEnumerable<CfOptionGroup> Grouped() => Results.GroupBy(option => option.Group).Select(group => new CfOptionGroup(group.Key, group));

    void Move(int step)
    {
        var options = Enabled();
        if (options.Length == 0) return;
        var index = Array.IndexOf(options, list?.SelectedItem as CfOption);
        Activate(options[index < 0 ? step > 0 ? 0 : options.Length - 1 : (index + step + options.Length) % options.Length]);
    }

    void Activate(CfOption? option)
    {
        if (list is null || option is null) return;
        list.SelectedItem = option;
        list.ScrollIntoView(option);
    }

    /// <summary>Loads the options after a short pause. The late answer of an older request is dropped.</summary>
    async void Search(string query)
    {
        if (LoadOptions is not { } load) return;
        request?.Cancel();
        query = query.Trim();
        (loaded, state) = ([], query.Length == 0 ? LoadState.Idle : LoadState.Loading);
        UpdateList();
        if (query.Length == 0) return;
        var current = request = new CancellationTokenSource();
        try
        {
            await Task.Delay(250, current.Token);
            var options = await load(query, current.Token);
            if (current.IsCancellationRequested) return;
            (loaded, state) = (options, LoadState.Loaded);
        }
        catch (Exception) when (!current.IsCancellationRequested)
        {
            // Every failure of the application's request has the same text.
            state = LoadState.Error;
        }
        catch (OperationCanceledException)
        {
            return;
        }
        UpdateList();
        Announce();
    }

    string Message => state switch
    {
        LoadState.Loading => LoadingLabel,
        LoadState.Error => LoadErrorLabel,
        _ => NoResultsLabel,
    };

    void Announce()
    {
        if (!IsOpen || EntryText.Trim().Length == 0) return;
        Say(Results.Count > 0 ? ResultsLabel(Results.Count) : Message);
    }

    void UpdateClear()
    {
        if (clear is null) return;
        clear.Visibility = IsClearable && !IsLocked && (EntryText.Length > 0 || !IsEmptyCore) ? Visibility.Visible : Visibility.Collapsed;
        AutomationProperties.SetName(clear, Header is string name ? $"{ClearLabel} {name}" : ClearLabel);
    }

    void UpdateList(CfOption? active = null)
    {
        if (popup is null || list is null || empty is null) return;
        // Before the first search there can be no options.
        var open = IsOpen && !IsLocked && !(LoadOptions is not null && state == LoadState.Idle && Options.Count == 0);
        if (open)
        {
            var groups = Grouped().ToArray();
            active ??= Selected ?? list.SelectedItem as CfOption;
            var hasGroups = groups.Any(group => group.Label.Length > 0);
            list.ItemsSource = hasGroups
                ? new CollectionViewSource { IsSourceGrouped = true, Source = groups }.View
                : groups.SelectMany(group => group).ToArray();
            var options = Enabled();
            Activate(active is not null && options.Contains(active) ? active : options.FirstOrDefault());
            list.Visibility = groups.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
            empty.Text = Message;
            empty.Visibility = groups.Length > 0 ? Visibility.Collapsed : Visibility.Visible;
            PlaceList();
        }
        if (popup.IsOpen != open && IsLoaded) popup.IsOpen = open;
        if (FrameworkElementAutomationPeer.FromElement(this) is Peer peer) peer.RaiseState(open);
    }

    void PlaceList()
    {
        if (popup is null || GetTemplateChild("PopupBorder") is not FrameworkElement border || GetTemplateChild("Chips") is not FrameworkElement chips) return;
        if (VisualTreeHelper.GetParent(VisualTreeHelper.GetParent(chips)) is not FrameworkElement box) return;
        popup.PlacementTarget = box;
        border.Width = box.ActualWidth;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfCombobox owner) : FrameworkElementAutomationPeer(owner), IExpandCollapseProvider
    {
        bool last;

        public ExpandCollapseState ExpandCollapseState => owner.popup?.IsOpen == true ? ExpandCollapseState.Expanded : ExpandCollapseState.Collapsed;
        public void Expand() => owner.IsOpen = true;
        public void Collapse() => owner.IsOpen = false;

        internal void RaiseState(bool open)
        {
            if (open == last) return;
            last = open;
            RaisePropertyChangedEvent(
                ExpandCollapsePatternIdentifiers.ExpandCollapseStateProperty,
                open ? ExpandCollapseState.Collapsed : ExpandCollapseState.Expanded,
                open ? ExpandCollapseState.Expanded : ExpandCollapseState.Collapsed);
        }

        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.ComboBox;
        protected override string GetNameCore() => AutomationProperties.GetName(owner) is { Length: > 0 } own ? own : owner.Header as string ?? "";
        protected override object GetPatternCore(PatternInterface pattern) =>
            pattern == PatternInterface.ExpandCollapse ? this : base.GetPatternCore(pattern);
    }
}

/// <summary>An option in the list of a <see cref="CfCombobox"/>.</summary>
public sealed partial class CfOptionRow : Grid
{
    readonly TextBlock label = new() { TextWrapping = TextWrapping.Wrap };
    readonly TextBlock description = new() { TextWrapping = TextWrapping.Wrap };
    readonly FontIcon check = new() { Glyph = "\uE73E", FontSize = 12, VerticalAlignment = VerticalAlignment.Center };

    /// <summary>Creates the row.</summary>
    public CfOptionRow()
    {
        ColumnDefinitions.Add(new());
        ColumnDefinitions.Add(new() { Width = GridLength.Auto });
        var texts = new StackPanel { Children = { label, description }, VerticalAlignment = VerticalAlignment.Center };
        texts.SetResource(StackPanel.SpacingProperty, "CfSpace0_5");
        Children.Add(texts);
        Children.Add(check);
        SetColumn(check, 1);
        label.SetResource(TextBlock.LineHeightProperty, "CfLineMd");
        description.SetResource(TextBlock.FontSizeProperty, "CfFontSm").SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
        check.SetBrush(IconElement.ForegroundProperty, CfColor.Accent);
        DataContextChanged += (_, _) => Update();
        Loaded += (_, _) => Update();
    }

    void Update()
    {
        if (DataContext is not CfOption option) return;
        label.Text = option.Label;
        description.Text = option.Description;
        description.Visibility = option.Description.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        var owner = Owner();
        var chosen = owner?.IsChosen(option) == true;
        label.FontWeight = chosen ? (Windows.UI.Text.FontWeight)CfResources.Find(this, "CfLabelWeight") : Microsoft.UI.Text.FontWeights.Normal;
        if (chosen) label.SetBrush(TextBlock.ForegroundProperty, CfColor.Accent);
        else label.ClearResource(TextBlock.ForegroundProperty);
        check.Visibility = chosen && owner!.IsMultiple ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <summary>The list is in a popup, so the tree above it does not have the field.</summary>
    CfCombobox? Owner()
    {
        DependencyObject? parent = this;
        while (parent is not null and not ListView) parent = VisualTreeHelper.GetParent(parent);
        return (parent as ListView)?.Tag as CfCombobox;
    }
}
