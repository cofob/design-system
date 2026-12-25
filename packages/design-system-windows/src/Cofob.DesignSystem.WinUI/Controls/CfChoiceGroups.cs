using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Markup;
using Windows.Foundation;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>The label, the controls, and the error of a group. In a wide CfFieldLayout the label is at the side.</summary>
public sealed partial class CfGroupPanel : Panel
{
    /// <summary>The width of the label at the side. Without a number the label is on top.</summary>
    public static readonly DependencyProperty LabelWidthProperty = DependencyProperty.Register(
        nameof(LabelWidth), typeof(double), typeof(CfGroupPanel), new(double.NaN, (target, _) => ((CfGroupPanel)target).InvalidateMeasure()));

    /// <inheritdoc cref="LabelWidthProperty"/>
    public double LabelWidth { get => (double)GetValue(LabelWidthProperty); set => SetValue(LabelWidthProperty, value); }

    internal bool IsErrorOnTop { get; set; }

    /// <summary>The label is only a name for assistive technology.</summary>
    internal bool IsLabelHidden
    {
        get;
        set
        {
            field = value;
            InvalidateMeasure();
        }
    }

    UIElement Label => Children[0];

    UIElement[] Rest => IsErrorOnTop ? [Children[2], Children[1]] : [Children[1], Children[2]];

    double Side => LabelWidth >= 0 && Label.Visibility == Visibility.Visible && !IsLabelHidden
        ? LabelWidth + CfResources.Number(this, "CfSpace3")
        : 0;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var (side, space) = (Side, CfResources.Number(this, "CfSpace2"));
        Label.Opacity = IsLabelHidden ? 0 : 1;
        Label.Measure(new(side > 0 ? LabelWidth : available.Width, double.PositiveInfinity));
        double width = 0, height = side > 0 || IsLabelHidden ? 0 : Label.DesiredSize.Height;
        if (side == 0 && !IsLabelHidden) width = Label.DesiredSize.Width;
        foreach (var child in Rest)
        {
            child.Measure(new(Math.Max(0, available.Width - side), double.PositiveInfinity));
            if (child.Visibility == Visibility.Collapsed) continue;
            height += child.DesiredSize.Height + (height > 0 ? space : 0);
            width = Math.Max(width, side + child.DesiredSize.Width);
        }
        return new(width, side > 0 ? Math.Max(height, Label.DesiredSize.Height) : height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var (side, space) = (Side, CfResources.Number(this, "CfSpace2"));
        double top = side > 0 || IsLabelHidden ? 0 : Label.DesiredSize.Height;
        Label.Arrange(IsLabelHidden ? new(0, 0, 0, 0) : new(0, 0, side > 0 ? LabelWidth : size.Width, Label.DesiredSize.Height));
        foreach (var child in Rest)
        {
            if (child.Visibility == Visibility.Collapsed) continue;
            top += top > 0 ? space : 0;
            child.Arrange(new(side, top, Math.Max(0, size.Width - side), child.DesiredSize.Height));
            top += child.DesiredSize.Height;
        }
        return size;
    }
}

/// <summary>The choices of a group: under each other, in columns, or in lines.</summary>
sealed partial class CfChoicePanel : Panel
{
    internal Orientation Orientation { get; set => Set(ref field, value); } = Orientation.Horizontal;
    internal double MinColumnWidth { get; set => Set(ref field, value); }

    /// <summary>The children share the width of the panel.</summary>
    internal bool IsFullWidth { get; set => Set(ref field, value); }

    /// <summary>The resources with the space between the children in a line and between the lines.</summary>
    internal (string Column, string Row) Gaps { get; init; }

    /// <summary>The panel has a new child.</summary>
    internal event Action? ChildrenChanged;

    UIElement[] known = [];

    void Set<T>(ref T field, T value)
    {
        field = value;
        InvalidateMeasure();
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var children = Children.ToArray();
        if (!children.SequenceEqual(known))
        {
            known = children;
            ChildrenChanged?.Invoke();
        }
        return Layout(available.Width, false);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        Layout(size.Width, true);
        return size;
    }

    Size Layout(double width, bool arrange)
    {
        var children = known.Where(child => child.Visibility == Visibility.Visible).ToArray();
        if (children.Length == 0) return new(0, 0);
        var column = CfResources.Number(this, Gaps.Column);
        var columns = 0;
        if (IsFullWidth && !double.IsInfinity(width)) columns = children.Length;
        else if (Orientation == Orientation.Vertical)
        {
            columns = MinColumnWidth > 0 && !double.IsInfinity(width)
                ? Math.Clamp((int)((width + column) / (Math.Min(width, MinColumnWidth) + column)), 1, children.Length)
                : 1;
        }
        var row = CfResources.Number(this, Orientation == Orientation.Vertical ? "CfChoiceGap" : Gaps.Row);
        var share = columns == 0 ? width : Math.Max(0, (width - column * (columns - 1)) / columns);
        if (!arrange)
        {
            foreach (var child in children) child.Measure(new(share, double.PositiveInfinity));
        }

        double top = 0, widest = 0;
        for (var start = 0; start < children.Length;)
        {
            double left = 0, height = 0;
            var end = start;
            while (end < children.Length && (columns > 0 ? end - start < columns : end == start || left + children[end].DesiredSize.Width <= width + 0.5))
            {
                left += (columns > 0 && !double.IsInfinity(share) ? share : children[end].DesiredSize.Width) + column;
                height = Math.Max(height, children[end].DesiredSize.Height);
                end++;
            }
            widest = Math.Max(widest, columns == 1 ? children[start].DesiredSize.Width : left - column);
            left = 0;
            foreach (var child in children[start..end])
            {
                var own = columns > 0 ? share : child.DesiredSize.Width;
                if (arrange) child.Arrange(new(left, top, own, height));
                left += own + column;
            }
            top += height + row;
            start = end;
        }
        return new(widest, top - row);
    }
}

/// <summary>
/// The base of the groups of choices. The Tag of a choice is its value. Without a Tag its value is the text.
/// </summary>
[ContentProperty(Name = nameof(Children))]
public abstract partial class CfChoiceGroup : CfGroup, ICfField
{
    /// <summary>Shows the Header. It is the name of the group for assistive technology in any case.</summary>
    public static readonly DependencyProperty IsHeaderVisibleProperty = DependencyProperty.Register(
        nameof(IsHeaderVisible), typeof(bool), typeof(CfChoiceGroup), new(true, (target, _) => ((CfChoiceGroup)target).UpdateHeader()));

    readonly HashSet<ToggleButton> known = [];
    bool isChanging;

    private protected CfChoiceGroup(CfChoicePanel panel)
    {
        Panel = panel;
        Content = panel;
        panel.ChildrenChanged += Listen;
        RegisterPropertyChangedCallback(Cf.SizeProperty, (_, _) => UpdateStyles());
        RegisterPropertyChangedCallback(Cf.ErrorProperty, (_, _) => UpdateErrors());
    }

    private protected CfChoicePanel Panel { get; }

    /// <summary>The choices.</summary>
    public UIElementCollection Children => Panel.Children;

    /// <inheritdoc cref="IsHeaderVisibleProperty"/>
    public bool IsHeaderVisible { get => (bool)GetValue(IsHeaderVisibleProperty); set => SetValue(IsHeaderVisibleProperty, value); }

    /// <summary>The values of the selected choices. A new list changes them.</summary>
    public IList<string> SelectedValues
    {
        get => Choices.Where(choice => choice.IsChecked == true).Select(ValueOf).ToArray();
        set
        {
            isChanging = true;
            foreach (var choice in Choices) choice.IsChecked = value.Contains(ValueOf(choice));
            isChanging = false;
            UpdateTabStop(null);
        }
    }

    /// <summary>A person or the code of the application changed a choice.</summary>
    public event EventHandler? SelectionChanged;

    bool ICfField.IsEmpty => SelectedValues.Count == 0;

    private protected IEnumerable<ToggleButton> Choices => Panel.Children.OfType<ToggleButton>();

    /// <summary>Only one choice is on.</summary>
    private protected virtual bool IsSingle => false;

    /// <summary>The name of the style for the choices, without the size. Without a name the choices keep their styles.</summary>
    private protected virtual string? StyleName => null;

    /// <summary>The arrow keys move the focus, and the group has one tab stop.</summary>
    private protected virtual bool HasArrowKeys => false;

    /// <summary>The value of a choice.</summary>
    static string ValueOf(ToggleButton choice) =>
        choice.Tag as string ?? choice.Content as string ?? AutomationProperties.GetName(choice);

    void Listen()
    {
        known.RemoveWhere(choice => !Panel.Children.Contains(choice));
        foreach (var choice in Choices.Where(known.Add).ToArray())
        {
            choice.Checked += OnChanged;
            choice.Unchecked += OnChanged;
            if (!HasArrowKeys) continue;
            choice.KeyDown += Move;
            choice.GotFocus += (sender, _) => UpdateTabStop((ToggleButton)sender);
        }
        UpdateStyles();
        UpdateErrors();
        UpdateTabStop(null);
    }

    void OnChanged(object sender, RoutedEventArgs args)
    {
        var choice = (ToggleButton)sender;
        if (isChanging || !known.Contains(choice)) return;
        // The new choice of a group of RadioButtons turns the old one off.
        if (choice is RadioButton && choice.IsChecked != true) return;
        if (IsSingle && choice.IsChecked == true)
        {
            isChanging = true;
            foreach (var other in Choices.Where(other => other != choice)) other.IsChecked = false;
            isChanging = false;
        }
        UpdateTabStop(choice);
        SelectionChanged?.Invoke(this, EventArgs.Empty);
    }

    void UpdateStyles()
    {
        if (StyleName is not { } name) return;
        foreach (var choice in Choices) Cf.UseStyle(choice, $"{name}{Cf.GetSize(this)}Style");
    }

    void UpdateErrors()
    {
        var visibility = Cf.GetError(this).Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        foreach (var choice in Choices) CfTemplate.SetGroupErrorVisibility(choice, visibility);
    }

    void UpdateTabStop(ToggleButton? stop)
    {
        if (!HasArrowKeys) return;
        stop ??= Choices.FirstOrDefault(choice => choice is { IsChecked: true, IsEnabled: true }) ?? Choices.FirstOrDefault(choice => choice.IsEnabled);
        foreach (var choice in Choices) choice.IsTabStop = choice == stop;
    }

    void Move(object sender, KeyRoutedEventArgs args)
    {
        var enabled = Choices.Where(choice => choice is { IsEnabled: true, Visibility: Visibility.Visible }).ToList();
        var index = enabled.IndexOf((ToggleButton)sender);
        var forward = FlowDirection == FlowDirection.LeftToRight ? 1 : -1;
        int? next = args.Key switch
        {
            VirtualKey.Right => index + forward,
            VirtualKey.Left => index - forward,
            VirtualKey.Down => index + 1,
            VirtualKey.Up => index - 1,
            VirtualKey.Home => 0,
            VirtualKey.End => enabled.Count - 1,
            _ => null,
        };
        if (next is null || index < 0) return;
        args.Handled = true;
        var choice = enabled[(next.Value + enabled.Count) % enabled.Count];
        UpdateTabStop(choice);
        choice.Focus(FocusState.Keyboard);
        if (choice is RadioButton) choice.IsChecked = true;
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        UpdateHeader();
    }

    void UpdateHeader()
    {
        if (GetTemplateChild("Parts") is CfGroupPanel parts) parts.IsLabelHidden = !IsHeaderVisible;
    }
}

/// <summary>Any number of CheckBoxes with one label.</summary>
public sealed partial class CfCheckboxGroup : CfChoiceGroup
{
    /// <summary>Puts the choices under each other or in lines.</summary>
    public static readonly DependencyProperty OrientationProperty = DependencyProperty.Register(
        nameof(Orientation), typeof(Orientation), typeof(CfCheckboxGroup),
        new(Orientation.Vertical, (target, args) => ((CfCheckboxGroup)target).Panel.Orientation = (Orientation)args.NewValue));

    /// <summary>The smallest width of a column. Vertical choices fill as many columns as there is space for. 0 is one column.</summary>
    public static readonly DependencyProperty MinColumnWidthProperty = DependencyProperty.Register(
        nameof(MinColumnWidth), typeof(double), typeof(CfCheckboxGroup),
        new(0d, (target, args) => ((CfCheckboxGroup)target).Panel.MinColumnWidth = (double)args.NewValue));

    /// <summary>Creates the group.</summary>
    public CfCheckboxGroup() : base(new() { Gaps = ("CfSpace5", "CfSpace3"), Orientation = Orientation.Vertical })
    {
    }

    /// <inheritdoc cref="OrientationProperty"/>
    public Orientation Orientation { get => (Orientation)GetValue(OrientationProperty); set => SetValue(OrientationProperty, value); }

    /// <inheritdoc cref="MinColumnWidthProperty"/>
    public double MinColumnWidth { get => (double)GetValue(MinColumnWidthProperty); set => SetValue(MinColumnWidthProperty, value); }
}

/// <summary>One of two to five short choices. The children are RadioButtons. For views of a page, use SelectorBar.</summary>
public sealed partial class CfSegmentedControl : CfChoiceGroup
{
    /// <summary>The choices share the width of the control.</summary>
    public static readonly DependencyProperty IsFullWidthProperty = DependencyProperty.Register(
        nameof(IsFullWidth), typeof(bool), typeof(CfSegmentedControl), new(false, (target, _) => ((CfSegmentedControl)target).UpdateWidth()));

    readonly Border border;

    /// <summary>Creates the control.</summary>
    public CfSegmentedControl() : base(new() { Gaps = ("CfSpace0_5", "CfSpace0_5") })
    {
        Content = null;
        border = new() { BorderThickness = new(1), Child = Panel };
        border.SetBrush(Border.BackgroundProperty, CfColor.SurfaceMuted).SetBrush(Border.BorderBrushProperty, CfColor.Border)
            .SetResource(Border.CornerRadiusProperty, "CfRadiusMd").SetResource(Border.PaddingProperty, "CfSpace0_5", space => new Thickness((double)space));
        Content = border;
        UpdateWidth();
    }

    /// <inheritdoc cref="IsFullWidthProperty"/>
    public bool IsFullWidth { get => (bool)GetValue(IsFullWidthProperty); set => SetValue(IsFullWidthProperty, value); }

    /// <summary>The value of the selected choice.</summary>
    public string? SelectedValue
    {
        get => SelectedValues.FirstOrDefault();
        set => SelectedValues = value is null ? Array.Empty<string>() : new[] { value };
    }

    private protected override string StyleName => "CfSegment";
    private protected override bool HasArrowKeys => true;

    void UpdateWidth()
    {
        Panel.IsFullWidth = IsFullWidth;
        border.HorizontalAlignment = IsFullWidth ? HorizontalAlignment.Stretch : HorizontalAlignment.Left;
    }
}

/// <summary>
/// ToggleButtons that turn options on and off. All of them can be off. For exactly one value use
/// <see cref="CfSegmentedControl"/>. The Header is only the name for assistive technology.
/// </summary>
public sealed partial class CfToggleGroup : CfChoiceGroup
{
    /// <summary>More than one button can be on.</summary>
    public static readonly DependencyProperty IsMultipleProperty = DependencyProperty.Register(
        nameof(IsMultiple), typeof(bool), typeof(CfToggleGroup), new(false));

    /// <summary>Creates the group.</summary>
    public CfToggleGroup() : base(new() { Gaps = ("CfSpace1", "CfSpace1") }) => IsHeaderVisible = false;

    /// <inheritdoc cref="IsMultipleProperty"/>
    public bool IsMultiple { get => (bool)GetValue(IsMultipleProperty); set => SetValue(IsMultipleProperty, value); }

    private protected override string StyleName => "CfToggleItem";
    private protected override bool HasArrowKeys => true;
    private protected override bool IsSingle => !IsMultiple;

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Header, AutomationControlType.ToolBar);
}
