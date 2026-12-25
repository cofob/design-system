using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>A selected value with a button that removes it.</summary>
public sealed partial class CfChip : Control
{
    /// <summary>The text.</summary>
    public static readonly DependencyProperty TextProperty =
        DependencyProperty.Register(nameof(Text), typeof(string), typeof(CfChip), new(""));

    /// <summary>Creates the chip.</summary>
    public CfChip()
    {
        DefaultStyleKey = typeof(CfChip);
        AutomationProperties.SetAccessibilityView(this, AccessibilityView.Content);
    }

    /// <inheritdoc cref="TextProperty"/>
    public string Text { get => (string)GetValue(TextProperty); set => SetValue(TextProperty, value); }

    internal string RemoveName { get; init; } = "";
    internal Action? Removed { get; init; }
    internal Button? Button { get; private set; }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Button = (Button)GetTemplateChild("Remove");
        AutomationProperties.SetName(Button, RemoveName);
        Button.Click += (_, _) => Removed?.Invoke();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Text, AutomationControlType.ListItem);
}

/// <summary>The chips of a field and its text box, which fills the rest of the last line.</summary>
public sealed partial class CfChipsPanel : Panel
{
    /// <summary>The chips come before the text box.</summary>
    internal IEnumerable<CfChip> Chips => Children.OfType<CfChip>();

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available) => Layout(available.Width, null);

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        Layout(size.Width, size.Height);
        return size;
    }

    Size Layout(double width, double? final)
    {
        var input = Children.OfType<TextBox>().First();
        var chips = Chips.ToArray();
        if (chips.Length == 0)
        {
            if (final is null) input.Measure(new(width, double.PositiveInfinity));
            else input.Arrange(new(0, 0, width, final.Value));
            return input.DesiredSize;
        }
        var padding = (Thickness)CfResources.Find(this, "CfChipsPadding");
        var (gap, rowGap) = (CfResources.Number(this, "CfSpace1"), CfResources.Number(this, "CfChipsRowGap"));
        var inner = Math.Max(0, width - padding.Left - padding.Right);
        // The smallest width of the text box is 4rem.
        const double smallest = 64;
        if (final is null)
        {
            foreach (var chip in chips) chip.Measure(new(inner, double.PositiveInfinity));
            input.Measure(new(double.IsInfinity(inner) ? smallest : inner, double.PositiveInfinity));
        }

        var lines = new List<(double Height, List<(UIElement Child, double Left, double Width)> Items)> { (0, []) };
        double left = 0;
        foreach (var child in (UIElement[])[.. chips, input])
        {
            var own = child == input ? smallest : child.DesiredSize.Width;
            if (lines[^1].Items.Count > 0 && left + own > inner + 0.5)
            {
                lines.Add((0, []));
                left = 0;
            }
            if (child == input && !double.IsInfinity(inner)) own = Math.Max(own, inner - left);
            lines[^1].Items.Add((child, left, own));
            lines[^1] = (Math.Max(lines[^1].Height, child.DesiredSize.Height), lines[^1].Items);
            left += own + gap;
        }
        var height = lines.Sum(line => line.Height) + rowGap * (lines.Count - 1);
        if (final is not null)
        {
            var top = Math.Max(padding.Top, (final.Value - height) / 2);
            foreach (var (rowHeight, items) in lines)
            {
                foreach (var (child, start, own) in items)
                {
                    child.Arrange(new(padding.Left + start, top + (rowHeight - child.DesiredSize.Height) / 2, own, child.DesiredSize.Height));
                }
                top += rowHeight + rowGap;
            }
        }
        return new(double.IsInfinity(width) ? lines.Max(line => line.Items.Sum(item => item.Width + gap)) + padding.Left + padding.Right : width, height + padding.Top + padding.Bottom);
    }
}

/// <summary>The base of the fields that show their values as chips in front of a text box.</summary>
public abstract partial class CfEntryField : Control, ICfField
{
    static DependencyProperty Register(string name, Type type, object? defaultValue, PropertyChangedCallback? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfEntryField), new(defaultValue, changed));

    /// <summary>The label.</summary>
    public static readonly DependencyProperty HeaderProperty =
        Register(nameof(Header), typeof(object), null, (target, _) => ((CfEntryField)target).UpdateName());

    /// <summary>The hint. An error replaces it.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(object), null);

    /// <summary>The text of the empty field.</summary>
    public static readonly DependencyProperty PlaceholderTextProperty = Register(nameof(PlaceholderText), typeof(string), "");

    /// <summary>The largest number of characters. 0 is no limit.</summary>
    public static readonly DependencyProperty MaxLengthProperty = Register(nameof(MaxLength), typeof(int), 0);

    /// <summary>Marks words with spelling mistakes.</summary>
    public static readonly DependencyProperty IsSpellCheckEnabledProperty = Register(nameof(IsSpellCheckEnabled), typeof(bool), false);

    /// <summary>A person can read and copy the values but not change them.</summary>
    public static readonly DependencyProperty IsReadOnlyProperty =
        Register(nameof(IsReadOnly), typeof(bool), false, (target, _) => ((CfEntryField)target).Render());

    CfFieldFrame? frame;
    CfChipsPanel? panel;
    string text = "";
    bool isComposing;

    private protected CfEntryField()
    {
        RegisterPropertyChangedCallback(Cf.ErrorProperty, (_, _) => UpdateError());
        RegisterPropertyChangedCallback(CfTemplate.ErrorVisibilityProperty, (_, _) => UpdateError());
        RegisterPropertyChangedCallback(AutomationProperties.NameProperty, (_, _) => UpdateName());
        IsEnabledChanged += (_, _) => Render();
        LostFocus += (_, _) => DispatcherQueue.TryEnqueue(() =>
        {
            // The window lost the focus if the element with the focus is still in the field.
            if (!HasFocus()) Left();
        });
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public object? Header { get => GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }
    public object? Description { get => GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }
    public string PlaceholderText { get => (string)GetValue(PlaceholderTextProperty); set => SetValue(PlaceholderTextProperty, value); }
    public int MaxLength { get => (int)GetValue(MaxLengthProperty); set => SetValue(MaxLengthProperty, value); }
    public bool IsSpellCheckEnabled { get => (bool)GetValue(IsSpellCheckEnabledProperty); set => SetValue(IsSpellCheckEnabledProperty, value); }
    public bool IsReadOnly { get => (bool)GetValue(IsReadOnlyProperty); set => SetValue(IsReadOnlyProperty, value); }
#pragma warning restore CS1591

    /// <summary>The name of the button that removes a value.</summary>
    public Func<string, string> RemoveLabel { get; set => Change(ref field, value); } = label => $"Remove {label}";

    /// <summary>The announcement after a value is added.</summary>
    public Func<string, string> AddedLabel { get; set; } = label => $"Added {label}";

    /// <summary>The announcement after a value is removed.</summary>
    public Func<string, string> RemovedLabel { get; set; } = label => $"Removed {label}";

    bool ICfField.IsEmpty => IsEmptyCore;

    private protected abstract bool IsEmptyCore { get; }

    /// <summary>The texts of the chips.</summary>
    private protected abstract IReadOnlyList<string> ChipTexts { get; }

    private protected abstract void RemoveAt(int index);

    /// <summary>A person changed the text.</summary>
    private protected abstract void Typed();

    /// <summary>The focus is no longer in the field.</summary>
    private protected abstract void Left();

    /// <summary>An error that the field found itself. It has priority.</summary>
    private protected string Problem
    {
        get;
        set
        {
            field = value;
            UpdateError();
        }
    } = "";

    private protected TextBox? Input { get; private set; }
    private protected bool IsLocked => !IsEnabled || IsReadOnly;
    private protected bool IsComposing => isComposing;

    /// <summary>The text that is not a value yet.</summary>
    private protected string EntryText
    {
        get => text;
        set
        {
            text = value;
            if (Input is null || Input.Text == value) return;
            Input.Text = value;
            Input.SelectionStart = value.Length;
        }
    }

    void Change<T>(ref T field, T value)
    {
        field = value;
        Render();
    }

    private protected bool HasFocus()
    {
        for (var element = XamlRoot is null ? null : FocusManager.GetFocusedElement(XamlRoot) as DependencyObject; element is not null; element = Microsoft.UI.Xaml.Media.VisualTreeHelper.GetParent(element))
        {
            if (element == this) return true;
        }
        return false;
    }

    private protected void FocusInput() => Input?.Focus(FocusState.Programmatic);

    private protected void Say(string message) => CfAnnounce.Say(this, message, GetType().Name);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        frame = (CfFieldFrame)GetTemplateChild("Frame");
        panel = (CfChipsPanel)GetTemplateChild("Chips");
        Input = (TextBox)GetTemplateChild("Input");
        Input.Text = text;
        Input.TextChanging += (_, _) =>
        {
            if (Input.Text == text) return;
            text = Input.Text;
            if (!isComposing) Typed();
        };
        Input.TextCompositionStarted += (_, _) => isComposing = true;
        Input.TextCompositionEnded += (_, _) =>
        {
            isComposing = false;
            Typed();
        };
        Input.PreviewKeyDown += (_, args) =>
        {
            if (!isComposing) OnInputKey(args);
        };
        Input.Loaded += (_, _) =>
        {
            if (CfField.Find<CfFieldMessage>(this) is { } message && AutomationProperties.GetDescribedBy(Input) is { } described && !described.Contains(message)) described.Add(message);
        };
        // The space between the chips is a part of the field.
        panel.PointerPressed += (_, args) =>
        {
            if (args.OriginalSource is not CfChipsPanel) return;
            FocusInput();
            args.Handled = true;
        };
        UpdateName();
        UpdateError();
        Render();
    }

    /// <summary>A key in the text box.</summary>
    private protected virtual void OnInputKey(KeyRoutedEventArgs args)
    {
        if (args.Key != Windows.System.VirtualKey.Back || text.Length > 0 || IsLocked || args.KeyStatus.WasKeyDown || ChipTexts.Count == 0) return;
        args.Handled = true;
        RemoveAt(ChipTexts.Count - 1);
    }

    /// <summary>Shows the chips.</summary>
    private protected void Render()
    {
        if (panel is null || Input is null) return;
        Input.IsReadOnly = IsReadOnly;
        var texts = ChipTexts;
        var old = panel.Chips.ToArray();
        if (!old.Select(chip => chip.Text).SequenceEqual(texts) || old.Any(chip => chip.RemoveName != RemoveLabel(chip.Text)))
        {
            var focused = Array.FindIndex(old, chip => chip.Button is { FocusState: not FocusState.Unfocused });
            foreach (var chip in old) panel.Children.Remove(chip);
            for (var index = 0; index < texts.Count; index++)
            {
                var label = texts[index];
                var chip = new CfChip { Text = label, RemoveName = RemoveLabel(label), Removed = () => Remove(label) };
                AutomationProperties.SetPositionInSet(chip, index + 1);
                AutomationProperties.SetSizeOfSet(chip, texts.Count);
                panel.Children.Insert(index, chip);
            }
            if (focused >= 0) FocusChip(focused);
            panel.InvalidateMeasure();
        }
        foreach (var chip in panel.Chips)
        {
            chip.IsEnabled = !IsLocked;
            chip.SetBrush(BackgroundProperty, IsEnabled ? CfColor.SurfaceMuted : CfColor.SurfaceRaised);
        }
        CfTemplate.SetIsTall(this, texts.Count > 0);
        // The placeholder belongs to a field without values.
        Input.PlaceholderText = texts.Count == 0 ? PlaceholderText : "";
        Input.Padding = (Thickness)CfResources.Find(this, texts.Count == 0 ? "CfInputPaddingMd" : "CfChipsInputPadding");

        void Remove(string label)
        {
            for (var index = 0; index < ChipTexts.Count; index++)
            {
                if (ChipTexts[index] != label) continue;
                RemoveAt(index);
                return;
            }
        }
    }

    /// <summary>After a chip is gone, the focus goes to the next one, or to the text box.</summary>
    void FocusChip(int index)
    {
        var chips = panel!.Chips.ToArray();
        if (chips.Length == 0)
        {
            FocusInput();
            return;
        }
        var chip = chips[Math.Min(index, chips.Length - 1)];
        chip.ApplyTemplate();
        chip.Button?.Focus(FocusState.Keyboard);
    }

    void UpdateName()
    {
        if (Input is null) return;
        var name = AutomationProperties.GetName(this);
        AutomationProperties.SetName(Input, name.Length > 0 ? name : Header as string ?? "");
    }

    void UpdateError()
    {
        if (frame is null || Input is null) return;
        var error = Problem.Length > 0 ? Problem : Cf.GetError(this);
        frame.Error = error;
        frame.ErrorVisibility = error.Length > 0 ? Visibility.Visible : CfTemplate.GetErrorVisibility(this);
        AutomationProperties.SetIsDataValidForForm(Input, frame.ErrorVisibility == Visibility.Collapsed);
        AutomationProperties.SetIsRequiredForForm(Input, Cf.GetIsRequired(this));
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Header as string);
}

/// <summary>A field for several values of free text. Enter, a comma, a tab, or a new line adds a value.</summary>
public sealed partial class CfTagsInput : CfEntryField
{
    /// <summary>The values. A value is in the field only once. A new list changes them.</summary>
    public static readonly DependencyProperty ValuesProperty = DependencyProperty.Register(
        nameof(Values), typeof(object), typeof(CfTagsInput), new(null, (target, _) => ((CfTagsInput)target).OnValues()));

    /// <summary>The largest number of values. 0 is no limit.</summary>
    public static readonly DependencyProperty MaxProperty =
        DependencyProperty.Register(nameof(Max), typeof(int), typeof(CfTagsInput), new(0));

    /// <summary>Creates the field.</summary>
    public CfTagsInput()
    {
        DefaultStyleKey = typeof(CfTagsInput);
        Loaded += (_, _) =>
        {
            if (Input is not null) Input.Paste -= OnPaste;
            if (Input is not null) Input.Paste += OnPaste;
        };
    }

    /// <inheritdoc cref="ValuesProperty"/>
    public IList<string> Values { get => (IList<string>?)GetValue(ValuesProperty) ?? []; set => SetValue(ValuesProperty, value); }

    /// <inheritdoc cref="MaxProperty"/>
    public int Max { get => (int)GetValue(MaxProperty); set => SetValue(MaxProperty, value); }

    /// <summary>Returns the error of a value that is not valid, or null.</summary>
    public Func<string, string?>? Validate { get; set; }

    /// <summary>The announcement for a value that is already in the field.</summary>
    public Func<string, string> DuplicateLabel { get; set; } = label => $"{label} is already added";

    /// <summary>The error if there are too many values.</summary>
    public Func<int, string> MaxLabel { get; set; } = max => $"Add no more than {max}.";

    /// <summary>The values changed.</summary>
    public event EventHandler? ValuesChanged;

    private protected override bool IsEmptyCore => Values.Count == 0;
    private protected override IReadOnlyList<string> ChipTexts => Values.ToArray();

    void OnValues()
    {
        Render();
        ValuesChanged?.Invoke(this, EventArgs.Empty);
    }

    private protected override void RemoveAt(int index)
    {
        var value = Values[index];
        Problem = "";
        Values = Values.Where((_, position) => position != index).ToArray();
        Say(RemovedLabel(value));
    }

    private protected override void Typed()
    {
        var comma = EntryText.LastIndexOfAny([',', '\t', '\r', '\n']);
        if (comma < 0)
        {
            Problem = "";
            return;
        }
        var after = EntryText[(comma + 1)..].TrimStart();
        var rest = Add(EntryText[..comma]);
        EntryText = string.Join(", ", ((string[])[rest, after]).Where(part => part.Length > 0));
    }

    private protected override void Left()
    {
        if (EntryText.Trim().Length > 0) Commit();
    }

    private protected override void OnInputKey(KeyRoutedEventArgs args)
    {
        if (args.Key == Windows.System.VirtualKey.Enter && EntryText.Trim().Length > 0 && !IsLocked)
        {
            args.Handled = true;
            Commit();
            return;
        }
        base.OnInputKey(args);
    }

    /// <summary>Adds the text of the field as a value.</summary>
    internal void Commit() => EntryText = Add(EntryText);

    /// <summary>A pasted list becomes values. The text box itself would keep only the first line.</summary>
    async void OnPaste(object sender, TextControlPasteEventArgs args)
    {
        var data = Windows.ApplicationModel.DataTransfer.Clipboard.GetContent();
        if (IsLocked || !data.Contains(Windows.ApplicationModel.DataTransfer.StandardDataFormats.Text)) return;
        args.Handled = true;
        Paste(await data.GetTextAsync());
    }

    internal void Paste(string pasted)
    {
        var (start, length) = Input is null ? (EntryText.Length, 0) : (Input.SelectionStart, Input.SelectionLength);
        var combined = EntryText[..start] + pasted + EntryText[(start + length)..];
        if (pasted.Trim().IndexOfAny([',', '\t', '\r', '\n']) >= 0)
        {
            EntryText = Add(combined);
            return;
        }
        EntryText = combined.Trim('\r', '\n');
        if (Input is not null) Input.SelectionStart = Math.Min(EntryText.Length, start + pasted.Length);
    }

    /// <summary>Adds the values of a text and returns the ones that are not valid or do not fit.</summary>
    string Add(string source)
    {
        var values = Values.ToList();
        List<string> added = [], duplicates = [], rejected = [];
        var error = "";
        foreach (var value in source.Split([',', '\t', '\r', '\n'], StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
        {
            if (values.Contains(value))
            {
                duplicates.Add(value);
                continue;
            }
            var problem = Max > 0 && values.Count >= Max ? MaxLabel(Max) : Validate?.Invoke(value);
            if (string.IsNullOrEmpty(problem))
            {
                values.Add(value);
                added.Add(value);
                continue;
            }
            if (error.Length == 0) error = problem;
            rejected.Add(value);
        }
        if (added.Count > 0) Values = values;
        Problem = error;
        Say(string.Join(". ", ((string[])[
            added.Count > 0 ? AddedLabel(string.Join(", ", added)) : "",
            duplicates.Count > 0 ? DuplicateLabel(string.Join(", ", duplicates)) : "",
        ]).Where(part => part.Length > 0)));
        return string.Join(", ", rejected);
    }
}
