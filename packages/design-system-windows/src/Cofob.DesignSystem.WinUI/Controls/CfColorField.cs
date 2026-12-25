using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.System;
using Windows.UI;

namespace Cofob.DesignSystem;

/// <summary>A color as a hexadecimal text, with a button that opens the ColorPicker of WinUI.</summary>
public sealed partial class CfColorField : Control, ICfField
{
    static DependencyProperty Register(string name, Type type, object? defaultValue, PropertyChangedCallback? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfColorField), new(defaultValue, changed));

    /// <summary>The label.</summary>
    public static readonly DependencyProperty HeaderProperty = Register(nameof(Header), typeof(object), null, (target, _) => ((CfColorField)target).UpdateNames());

    /// <summary>The hint. An error replaces it.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(object), null);

    /// <summary>The color as <c>#rrggbb</c>. Empty text is no color. Text that is not a color does not change the value.</summary>
    public static readonly DependencyProperty ValueProperty =
        Register(nameof(Value), typeof(string), "", (target, args) => ((CfColorField)target).OnValue((string)args.OldValue, (string)args.NewValue));

    /// <summary>The name of the button that opens the color picker. The label comes before it.</summary>
    public static readonly DependencyProperty PickerLabelProperty =
        Register(nameof(PickerLabel), typeof(string), "Color picker", (target, _) => ((CfColorField)target).UpdateNames());

    /// <summary>A person can read and copy the color but not change it.</summary>
    public static readonly DependencyProperty IsReadOnlyProperty =
        Register(nameof(IsReadOnly), typeof(bool), false, (target, _) => ((CfColorField)target).Render());

    TextBox? input;
    Button? swatch;
    Flyout? flyout;
    ColorPicker? picker;
    string committed = "";
    bool isWriting;

    /// <summary>Creates the field.</summary>
    public CfColorField()
    {
        DefaultStyleKey = typeof(CfColorField);
        RegisterPropertyChangedCallback(PaddingProperty, (_, _) => UpdatePadding());
        RegisterPropertyChangedCallback(Cf.ErrorProperty, (_, _) => UpdateNames());
        RegisterPropertyChangedCallback(Cf.IsRequiredProperty, (_, _) => UpdateNames());
        RegisterPropertyChangedCallback(AutomationProperties.NameProperty, (_, _) => UpdateNames());
        IsEnabledChanged += (_, _) => Render();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public object? Header { get => GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }
    public object? Description { get => GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }
    public string Value { get => (string)GetValue(ValueProperty); set => SetValue(ValueProperty, value ?? ""); }
    public string PickerLabel { get => (string)GetValue(PickerLabelProperty); set => SetValue(PickerLabelProperty, value); }
    public bool IsReadOnly { get => (bool)GetValue(IsReadOnlyProperty); set => SetValue(IsReadOnlyProperty, value); }
#pragma warning restore CS1591

    /// <summary>The color changed.</summary>
    public event EventHandler? ValueChanged;

    /// <summary>A person finished a change: the text, or all changes in the color picker.</summary>
    public event EventHandler? ValueCommitted;

    bool ICfField.IsEmpty => Value.Length == 0;

    /// <summary>The color picker is open.</summary>
    public bool IsPickerOpen
    {
        get => flyout is { IsOpen: true };
        set
        {
            if (value) OpenPicker();
            else flyout?.Hide();
        }
    }

    /// <summary>Writes <c>#rgb</c> and <c>#rrggbb</c>, with or without <c>#</c>, as <c>#rrggbb</c>. Returns null for other text.</summary>
    internal static string? Normalize(string text)
    {
        var digits = text.Trim();
        if (digits.StartsWith('#')) digits = digits[1..];
        if (digits.Length is not (3 or 6) || !digits.All(char.IsAsciiHexDigit)) return null;
        if (digits.Length == 3) digits = string.Concat(digits.Select(digit => $"{digit}{digit}"));
        return $"#{digits.ToLowerInvariant()}";
    }

    static Color Parse(string value)
    {
        var number = uint.Parse(value.AsSpan(1), NumberStyles.HexNumber, CultureInfo.InvariantCulture);
        return Color.FromArgb(255, (byte)(number >> 16), (byte)(number >> 8), (byte)number);
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        input = (TextBox)GetTemplateChild("Input");
        swatch = (Button)GetTemplateChild("Swatch");
        // The button is a square in each size.
        swatch.SizeChanged += (_, args) =>
        {
            var side = Math.Max(CfResources.Number(this, "CfTargetSize"), args.NewSize.Height);
            if (Math.Abs(swatch.Width - side) > 0.1 || double.IsNaN(swatch.Width)) swatch.Width = side;
        };
        swatch.Click += (_, _) => OpenPicker();
        input.LostFocus += (_, _) => Settle();
        input.KeyDown += (_, args) =>
        {
            if (args.Key == VirtualKey.Enter) Settle();
            else if (args.Key == VirtualKey.Escape && input.Text != Value)
            {
                // The same key must not close a dialog around the field too.
                args.Handled = true;
                input.Text = Value;
            }
        };
        UpdatePadding();
        UpdateNames();
        Render();
    }

    void OnValue(string old, string value)
    {
        if (isWriting) return;
        // Only colors are values.
        var next = value.Trim().Length == 0 ? "" : Normalize(value) ?? old;
        isWriting = true;
        Value = next;
        isWriting = false;
        Render();
        if (!HasChange()) committed = next;
        if (next != old) ValueChanged?.Invoke(this, EventArgs.Empty);
    }

    bool isChanging;

    /// <summary>A person changes the value, so its end is a commit.</summary>
    bool HasChange() => isChanging;

    void Change(string value)
    {
        isChanging = true;
        Value = value;
        isChanging = false;
    }

    void Commit()
    {
        if (committed == Value) return;
        committed = Value;
        ValueCommitted?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>Text that is not a color returns to the last one.</summary>
    internal void Settle()
    {
        if (input is null) return;
        var next = input.Text.Trim().Length == 0 ? "" : Normalize(input.Text) ?? Value;
        Change(next);
        if (input.Text != next) input.Text = next;
        Commit();
    }

    void OpenPicker()
    {
        if (swatch is null || !IsEnabled || IsReadOnly) return;
        if (flyout is null)
        {
            picker = new() { IsAlphaEnabled = false, IsMoreButtonVisible = false };
            picker.ColorChanged += (_, args) =>
            {
                if (!isWriting && flyout is { IsOpen: true }) Change($"#{args.NewColor.R:x2}{args.NewColor.G:x2}{args.NewColor.B:x2}");
            };
            flyout = new() { Content = picker, Placement = Microsoft.UI.Xaml.Controls.Primitives.FlyoutPlacementMode.BottomEdgeAlignedLeft };
            flyout.Closed += (_, _) => Commit();
        }
        ShowInPicker();
        flyout.ShowAt(swatch);
    }

    /// <summary>The picker of the field, after it was open.</summary>
    internal ColorPicker? Picker => picker;

    void ShowInPicker()
    {
        if (picker is null || Value.Length == 0 || picker.Color == Parse(Value)) return;
        isWriting = true;
        picker.Color = Parse(Value);
        isWriting = false;
    }

    void Render()
    {
        if (input is null || swatch is null) return;
        if (input.Text != Value) input.Text = Value;
        input.IsReadOnly = IsReadOnly;
        swatch.IsEnabled = IsEnabled && !IsReadOnly;
        ((Border)GetTemplateChild("Color")).Background = Value.Length == 0 ? null : new SolidColorBrush(Parse(Value));
        ((UIElement)GetTemplateChild("NoColor")).Visibility = Value.Length == 0 ? Visibility.Visible : Visibility.Collapsed;
        ShowInPicker();
    }

    /// <summary>The button is before the text, so the text has a smaller padding there.</summary>
    void UpdatePadding()
    {
        if (input is not null) input.Padding = Padding with { Left = CfResources.Number(this, "CfSpace1") };
    }

    void UpdateNames()
    {
        if (input is null || swatch is null) return;
        var name = AutomationProperties.GetName(this) is { Length: > 0 } own ? own : Header as string ?? "";
        AutomationProperties.SetName(input, name);
        AutomationProperties.SetName(swatch, $"{name} {PickerLabel}".Trim());
        AutomationProperties.SetIsDataValidForForm(input, Cf.GetError(this).Length == 0);
        AutomationProperties.SetIsRequiredForForm(input, Cf.GetIsRequired(this));
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Header as string);
}
