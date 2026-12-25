using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>
/// A label, a hint, and an error for a control that has none of its own. <see cref="Cf.ErrorProperty"/> and
/// <see cref="Cf.IsRequiredProperty"/> of the field apply to its first control.
/// </summary>
public partial class CfField : ContentControl
{
    /// <summary>The label.</summary>
    public static readonly DependencyProperty HeaderProperty = DependencyProperty.Register(
        nameof(Header), typeof(object), typeof(CfField), new(null, (target, _) => ((CfField)target).Describe()));

    /// <summary>The hint. An error replaces it.</summary>
    public static readonly DependencyProperty DescriptionProperty =
        DependencyProperty.Register(nameof(Description), typeof(object), typeof(CfField), new(null));

    /// <summary>Shown at the end of the message, such as the number of characters.</summary>
    public static readonly DependencyProperty MessageEndProperty =
        DependencyProperty.Register(nameof(MessageEnd), typeof(object), typeof(CfField), new(null));

    /// <summary>Creates the field.</summary>
    public CfField()
    {
        DefaultStyleKey = typeof(CfField);
        Loaded += (_, _) => Describe();
        RegisterPropertyChangedCallback(Cf.ErrorProperty, (_, _) => Describe());
        RegisterPropertyChangedCallback(Cf.IsRequiredProperty, (_, _) => Describe());
    }

    /// <inheritdoc cref="HeaderProperty"/>
    public object? Header { get => GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }

    /// <inheritdoc cref="DescriptionProperty"/>
    public object? Description { get => GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }

    /// <inheritdoc cref="MessageEndProperty"/>
    public object? MessageEnd { get => GetValue(MessageEndProperty); set => SetValue(MessageEndProperty, value); }

    /// <summary>The controls that have the error of the field.</summary>
    protected virtual Control[] Controls => FirstControl(Content as DependencyObject) is { } first ? [first] : [];

    /// <summary>The label is also the name of the control.</summary>
    protected virtual bool NamesControls => true;

    /// <summary>Gives the control the name, the message, and the border of the field.</summary>
    void Describe()
    {
        if (!IsLoaded) return;
        var message = Find<CfFieldMessage>(this);
        var error = Cf.GetError(this).Length > 0;
        foreach (var control in Controls)
        {
            // The control is an own element for assistive technology, so it needs the name of the field.
            if (NamesControls && Header is string name && AutomationProperties.GetName(control) is "" && control is not ContentControl { Content: string })
            {
                AutomationProperties.SetName(control, name);
            }
            if (message is not null && AutomationProperties.GetDescribedBy(control) is { } described && !described.Contains(message)) described.Add(message);
            AutomationProperties.SetIsRequiredForForm(control, Cf.GetIsRequired(this));
            AutomationProperties.SetIsDataValidForForm(control, !error);
            CfTemplate.SetErrorVisibility(control, error ? Visibility.Visible : Visibility.Collapsed);
        }
    }

    internal static Control? FirstControl(DependencyObject? root)
    {
        if (root is CfField field) return field.Controls.FirstOrDefault();
        if (root is Control { IsTabStop: true } or AutoSuggestBox or NumberBox or TimePicker) return (Control)root;
        for (var index = 0; root is not null && index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            if (FirstControl(VisualTreeHelper.GetChild(root, index)) is { } found) return found;
        }
        return null;
    }

    internal static T? Find<T>(DependencyObject root) where T : class
    {
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            var child = VisualTreeHelper.GetChild(root, index);
            if ((child as T ?? Find<T>(child)) is { } found) return found;
        }
        return null;
    }
}

/// <summary>Some short controls with one label. Text fields share the width. Give each control an AutomationProperties.Name.</summary>
[ContentProperty(Name = nameof(Children))]
public sealed partial class CfFieldRow : CfField
{
    /// <summary>A control at the end of the row, such as an icon button.</summary>
    public static readonly DependencyProperty ActionProperty = DependencyProperty.Register(
        nameof(Action), typeof(object), typeof(CfFieldRow), new(null, (target, args) => ((CfFieldRow)target).action.Content = args.NewValue));

    readonly CfFieldRowPanel panel = new();
    readonly ContentPresenter action = new() { VerticalAlignment = VerticalAlignment.Center };

    /// <summary>Creates the row.</summary>
    public CfFieldRow()
    {
        var grid = new Grid
        {
            ColumnDefinitions = { new() { Width = new(1, GridUnitType.Star) }, new() { Width = GridLength.Auto } },
            Children = { panel, action },
        };
        Grid.SetColumn(action, 1);
        action.SetResource(MarginProperty, "CfSpace2", space => action.Content is null ? new Thickness(0) : new Thickness((double)space, 0, 0, 0));
        Content = grid;
    }

    /// <summary>The controls of the row.</summary>
    public UIElementCollection Children => panel.Children;

    /// <inheritdoc cref="ActionProperty"/>
    public object? Action { get => GetValue(ActionProperty); set => SetValue(ActionProperty, value); }

    /// <summary>The label is the name of the group, and each control has its own name.</summary>
    protected override bool NamesControls => false;

    /// <inheritdoc/>
    protected override Control[] Controls => [.. panel.Children.OfType<Control>()];

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Header as string);
}

/// <summary>The controls of a <see cref="CfFieldRow"/>.</summary>
sealed partial class CfFieldRowPanel : Panel
{
    double Space => CfResources.Number(this, "CfSpace2");

    /// <summary>A choice has the width of its text.</summary>
    static bool IsChoice(UIElement child) => child is ToggleButton or ToggleSwitch or Button;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available) => Layout(available.Width, null);

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        Layout(size.Width, size);
        return size;
    }

    /// <summary>Text fields share the free space. Choices continue on the next line.</summary>
    Size Layout(double width, Size? final)
    {
        var children = Children.Where(child => child.Visibility == Visibility.Visible).ToArray();
        if (children.Length == 0) return new(0, 0);
        if (final is null)
        {
            foreach (var child in children.Where(IsChoice)) child.Measure(new(width, double.PositiveInfinity));
        }
        var fields = children.Count(child => !IsChoice(child));
        var free = width - children.SkipLast(1).Sum(After) - children.Where(IsChoice).Sum(child => child.DesiredSize.Width);
        // Without a limit, a field has its own width.
        var share = fields == 0 ? 0 : double.IsInfinity(free) ? double.PositiveInfinity : Math.Max(0, free / fields);
        if (final is null)
        {
            foreach (var child in children.Where(child => !IsChoice(child))) child.Measure(new(share, double.PositiveInfinity));
        }

        // The next label must not look like a part of this one.
        double After(UIElement child) => IsChoice(child) && child is not Button ? Space * 2 : Space;

        double x = 0, y = 0, row = 0, widest = 0;
        var line = new List<(UIElement Child, double X, double Width)>();
        foreach (var child in children)
        {
            var own = IsChoice(child) || double.IsInfinity(share) ? child.DesiredSize.Width : share;
            if (line.Count > 0 && fields == 0 && x + own > width + 0.5) Finish();
            line.Add((child, x, own));
            row = Math.Max(row, child.DesiredSize.Height);
            widest = Math.Max(widest, x + own);
            x += own + After(child);
        }
        Finish();
        return new(widest, y - CfResources.Number(this, "CfSpace1"));

        void Finish()
        {
            if (final is not null)
            {
                foreach (var (child, left, own) in line)
                {
                    child.Arrange(new(left, y + (row - child.DesiredSize.Height) / 2, own, child.DesiredSize.Height));
                }
            }
            y += row + CfResources.Number(this, "CfSpace1");
            (x, row) = (0, 0);
            line.Clear();
        }
    }
}

/// <summary>Some fields with one label. <see cref="Control.IsEnabled"/> applies to all fields.</summary>
[ContentProperty(Name = nameof(Children))]
public sealed partial class CfFieldset : CfGroup
{
    readonly CfFieldLayout panel = new() { IsStacked = true };

    /// <summary>Creates the group.</summary>
    public CfFieldset() => Content = panel;

    /// <summary>The fields.</summary>
    public UIElementCollection Children => panel.Children;

    internal CfFieldLayout Panel => panel;

    private protected override bool IsErrorOnTop => true;
}

/// <summary>A label, a description, and an error for a group of controls.</summary>
public partial class CfGroup : ContentControl
{
    /// <summary>The label.</summary>
    public static readonly DependencyProperty HeaderProperty = DependencyProperty.Register(
        nameof(Header), typeof(string), typeof(CfGroup), new(""));

    /// <summary>The text between the label and the controls.</summary>
    public static readonly DependencyProperty DescriptionProperty = DependencyProperty.Register(
        nameof(Description), typeof(string), typeof(CfGroup), new(""));

    /// <summary>Creates the group.</summary>
    private protected CfGroup() => DefaultStyleKey = typeof(CfGroup);

    /// <summary>The error is above the controls and not under them.</summary>
    private protected virtual bool IsErrorOnTop => false;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (GetTemplateChild("Parts") is CfGroupPanel parts) parts.IsErrorOnTop = IsErrorOnTop;
    }

    /// <inheritdoc cref="HeaderProperty"/>
    public string Header { get => (string)GetValue(HeaderProperty); set => SetValue(HeaderProperty, value ?? ""); }

    /// <inheritdoc cref="DescriptionProperty"/>
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value ?? ""); }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Header);
}

/// <summary>Fields under each other. In a wide layout the labels are in a column at the side.</summary>
public sealed partial class CfFieldLayout : Panel
{
    /// <summary>The width of the labels. Without a number it is 30% of the layout, from 6 to 12 letters wide.</summary>
    public static readonly DependencyProperty LabelWidthProperty = DependencyProperty.Register(
        nameof(LabelWidth), typeof(double), typeof(CfFieldLayout), new(double.NaN, (target, _) => ((CfFieldLayout)target).InvalidateMeasure()));

    /// <summary>The labels are always on top.</summary>
    public static readonly DependencyProperty IsStackedProperty = DependencyProperty.Register(
        nameof(IsStacked), typeof(bool), typeof(CfFieldLayout), new(false, (target, _) => ((CfFieldLayout)target).InvalidateMeasure()));

    /// <summary>Creates the layout.</summary>
    public CfFieldLayout() => ActualThemeChanged += (_, _) => InvalidateMeasure();

    /// <inheritdoc cref="LabelWidthProperty"/>
    public double LabelWidth { get => (double)GetValue(LabelWidthProperty); set => SetValue(LabelWidthProperty, value); }

    /// <inheritdoc cref="IsStackedProperty"/>
    public bool IsStacked { get => (bool)GetValue(IsStackedProperty); set => SetValue(IsStackedProperty, value); }

    double Space => CfResources.Number(this, IsStacked ? "CfSpace4" : "CfSpace3");

    /// <summary>The width of the column of labels, or no number if the labels are on top.</summary>
    double Column(double width)
    {
        var letter = CfResources.Number(this, "CfFontMd");
        if (IsStacked || double.IsInfinity(width) || width <= 18 * letter) return double.NaN;
        return double.IsNaN(LabelWidth) ? Math.Clamp(width * 0.3, 6 * letter, 12 * letter) : LabelWidth;
    }

    /// <summary>A choice and a button have no label at the side. They start at the column of the fields.</summary>
    static bool HasOwnLabel(UIElement child) => child is ToggleButton or ToggleSwitch or ButtonBase;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var column = Column(available.Width);
        double height = 0, width = 0;
        foreach (var child in Children)
        {
            if (child is CfFieldset set)
            {
                set.Panel.IsStacked = double.IsNaN(column);
                set.Panel.LabelWidth = column;
            }
            else if (!HasOwnLabel(child)) CfTemplate.SetLabelWidth(child, column);
            var left = HasOwnLabel(child) && !double.IsNaN(column) ? column + Space : 0;
            child.Measure(new(Math.Max(0, available.Width - left), double.PositiveInfinity));
            if (child.Visibility == Visibility.Collapsed) continue;
            height += child.DesiredSize.Height + (height > 0 ? Space : 0);
            width = Math.Max(width, left + child.DesiredSize.Width);
        }
        return new(double.IsInfinity(available.Width) ? width : available.Width, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var column = Column(size.Width);
        double top = 0;
        foreach (var child in Children)
        {
            if (child.Visibility == Visibility.Collapsed) continue;
            var left = HasOwnLabel(child) && !double.IsNaN(column) ? column + Space : 0;
            child.Arrange(new(left, top, Math.Max(0, size.Width - left), child.DesiredSize.Height));
            top += child.DesiredSize.Height + Space;
        }
        return size;
    }
}
