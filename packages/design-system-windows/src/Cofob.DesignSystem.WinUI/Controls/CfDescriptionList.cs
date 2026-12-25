using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>The place of a description.</summary>
public enum CfDescriptionLayout
{
    /// <summary>Under its term.</summary>
    Stacked,

    /// <summary>Next to its term. In a narrow list it is under the term.</summary>
    SideBySide,
}

/// <summary>Terms with their descriptions. The children are CfDescription.</summary>
public sealed partial class CfDescriptionList : Panel
{
    static DependencyProperty Register(string name, Type type, object value) =>
        DependencyProperty.Register(name, type, typeof(CfDescriptionList), new(value, (target, _) => ((CfDescriptionList)target).Update()));

    /// <summary>The place of the descriptions.</summary>
    public static readonly DependencyProperty LayoutProperty = Register(nameof(Layout), typeof(CfDescriptionLayout), CfDescriptionLayout.Stacked);

    /// <summary>Shows a line between the items.</summary>
    public static readonly DependencyProperty IsDividedProperty = Register(nameof(IsDivided), typeof(bool), false);

    /// <summary>Puts the descriptions side by side at the end of the row, for numbers.</summary>
    public static readonly DependencyProperty IsEndAlignedProperty = Register(nameof(IsEndAligned), typeof(bool), false);

    /// <summary>The width of the terms side by side. Without it, it is 192 in the comfortable density.</summary>
    public static readonly DependencyProperty TermWidthProperty = Register(nameof(TermWidth), typeof(double), double.NaN);

    /// <summary>The smallest width of a column. Without it, there is one column.</summary>
    public static readonly DependencyProperty MinColumnWidthProperty = Register(nameof(MinColumnWidth), typeof(double), double.NaN);

    /// <summary>Creates the list.</summary>
    public CfDescriptionList()
    {
        ActualThemeChanged += (_, _) => Update();
        Loaded += (_, _) => Update();
    }

    /// <inheritdoc cref="LayoutProperty"/>
    public CfDescriptionLayout Layout { get => (CfDescriptionLayout)GetValue(LayoutProperty); set => SetValue(LayoutProperty, value); }

    /// <inheritdoc cref="IsDividedProperty"/>
    public bool IsDivided { get => (bool)GetValue(IsDividedProperty); set => SetValue(IsDividedProperty, value); }

    /// <inheritdoc cref="IsEndAlignedProperty"/>
    public bool IsEndAligned { get => (bool)GetValue(IsEndAlignedProperty); set => SetValue(IsEndAlignedProperty, value); }

    /// <inheritdoc cref="TermWidthProperty"/>
    public double TermWidth { get => (double)GetValue(TermWidthProperty); set => SetValue(TermWidthProperty, value); }

    /// <inheritdoc cref="MinColumnWidthProperty"/>
    public double MinColumnWidth { get => (double)GetValue(MinColumnWidthProperty); set => SetValue(MinColumnWidthProperty, value); }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, null, AutomationControlType.List);

    internal double TermSize => double.IsNaN(TermWidth) ? 192 * CfResources.Number(this, "CfDensityScale") : TermWidth;

    void Update()
    {
        foreach (var item in Children.OfType<CfDescription>()) item.Update();
        InvalidateMeasure();
    }

    UIElement[] Shown => [.. Children.Where(child => child.Visibility == Visibility.Visible)];

    (int Columns, double Width, double Gap, double RowGap) Sizes(double available)
    {
        var gap = CfResources.Number(this, "CfSpace4");
        var row = IsDivided ? 0 : Layout == CfDescriptionLayout.SideBySide ? CfResources.Number(this, "CfSpace3") : gap;
        if (double.IsInfinity(available)) return (1, available, gap, row);
        var most = IsDivided || double.IsNaN(MinColumnWidth) ? 1 : Math.Max(1, (int)((available + gap) / (MinColumnWidth + gap)));
        var columns = Math.Clamp(Shown.Length, 1, most);
        return (columns, (available - gap * (columns - 1)) / columns, gap, row);
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var (columns, width, gap, rowGap) = Sizes(available.Width);
        var children = Shown;
        foreach (var (child, index) in children.Select((child, index) => (child, index)))
        {
            (child as CfDescription)?.Place(IsDivided, index, children.Length);
            child.Measure(new(width, double.PositiveInfinity));
        }
        var rows = children.Chunk(columns).ToArray();
        return new(
            double.IsInfinity(available.Width) ? children.Select(child => child.DesiredSize.Width).DefaultIfEmpty().Max() : available.Width,
            rows.Sum(row => row.Max(child => child.DesiredSize.Height)) + rowGap * Math.Max(0, rows.Length - 1));
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var (columns, width, gap, rowGap) = Sizes(size.Width);
        var top = 0d;
        foreach (var row in Shown.Chunk(columns))
        {
            var height = row.Max(child => child.DesiredSize.Height);
            for (var index = 0; index < row.Length; index++) row[index].Arrange(new(index * (width + gap), top, width, height));
            top += height + rowGap;
        }
        return size;
    }
}

/// <summary>A term and its description, which is the content.</summary>
public sealed partial class CfDescription : ContentControl
{
    static DependencyProperty Register(string name, Type type, object value) =>
        DependencyProperty.Register(name, type, typeof(CfDescription), new(value, (target, _) => ((CfDescription)target).Update()));

    /// <summary>The term.</summary>
    public static readonly DependencyProperty TermProperty = Register(nameof(Term), typeof(string), "");

    /// <summary>A quiet text after the term.</summary>
    public static readonly DependencyProperty DetailProperty = Register(nameof(Detail), typeof(string), "");

    /// <summary>The item is the sum of the others.</summary>
    public static readonly DependencyProperty IsTotalProperty = Register(nameof(IsTotal), typeof(bool), false);

    /// <summary>Creates the item.</summary>
    public CfDescription() => DefaultStyleKey = typeof(CfDescription);

    /// <inheritdoc cref="TermProperty"/>
    public string Term { get => (string)GetValue(TermProperty); set => SetValue(TermProperty, value); }

    /// <inheritdoc cref="DetailProperty"/>
    public string Detail { get => (string)GetValue(DetailProperty); set => SetValue(DetailProperty, value); }

    /// <inheritdoc cref="IsTotalProperty"/>
    public bool IsTotal { get => (bool)GetValue(IsTotalProperty); set => SetValue(IsTotalProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Term, AutomationControlType.ListItem);

    internal void Place(bool divided, int index, int count)
    {
        AutomationProperties.SetPositionInSet(this, index + 1);
        AutomationProperties.SetSizeOfSet(this, count);
        var (first, last) = (index == 0, index == count - 1);
        var space = divided ? CfResources.Number(this, "CfSpace3") : 0;
        Padding = new(0, first ? 0 : space, 0, last ? 0 : space);
        BorderThickness = new(0, divided && !first ? 1 : 0, 0, 0);
    }

    internal void Update()
    {
        if (GetTemplateChild("Parts") is not CfTermPanel parts) return;
        var list = Parent as CfDescriptionList;
        parts.IsSideBySide = list is { Layout: CfDescriptionLayout.SideBySide };
        parts.IsEndAligned = list is { IsEndAligned: true };
        parts.TermWidth = list?.TermSize ?? 0;
        parts.InvalidateMeasure();
        // Numbers at the end of the rows are under each other.
        Microsoft.UI.Xaml.Documents.Typography.SetNumeralAlignment((DependencyObject)GetTemplateChild("Text"), parts.IsEndAligned ? FontNumeralAlignment.Tabular : FontNumeralAlignment.Normal);
        ((Microsoft.UI.Xaml.Documents.Run)GetTemplateChild("TermText")).Text = Term;
        ((Microsoft.UI.Xaml.Documents.Run)GetTemplateChild("DetailText")).Text = Detail.Length > 0 ? $"  {Detail}" : "";
        var term = (TextBlock)GetTemplateChild("TermBlock");
        term.SetBrush(TextBlock.ForegroundProperty, IsTotal ? CfColor.TextStrong : CfColor.TextMuted);
        term.FontWeight = IsTotal ? FontWeights.SemiBold : FontWeights.Medium;
        FontWeight = IsTotal ? FontWeights.SemiBold : FontWeights.Normal;
    }
}

/// <summary>The term and the description. The template of CfDescription uses it.</summary>
public sealed partial class CfTermPanel : CfPanel
{
    internal bool IsSideBySide { get; set; }
    internal bool IsEndAligned { get; set; }
    internal double TermWidth { get; set; }

    /// <inheritdoc/>
    protected override CfAlign DefaultAlign => CfAlign.Baseline;

    double Space => CfResources.Number(this, "CfSpace4");

    /// <summary>The web puts the description under the term if the term would have more than 45% of the row.</summary>
    bool IsSide(double width) => IsSideBySide && (IsEndAligned || width * 0.45 >= TermWidth + Space);

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        ForgetBaselines();
        if (Children is not [var term, var text]) return default;
        if (!IsSide(available.Width))
        {
            foreach (var child in Children) child.Measure(new(available.Width, double.PositiveInfinity));
            return new(Children.Max(child => child.DesiredSize.Width), Children.Sum(child => child.DesiredSize.Height));
        }
        if (IsEndAligned)
        {
            text.Measure(new(available.Width, double.PositiveInfinity));
            term.Measure(new(Math.Max(0, available.Width - Space - text.DesiredSize.Width), double.PositiveInfinity));
        }
        else
        {
            term.Measure(new(TermWidth, double.PositiveInfinity));
            text.Measure(new(Math.Max(0, available.Width - TermWidth - Space), double.PositiveInfinity));
        }
        var line = Math.Max(Baseline(term), Baseline(text));
        return new(double.IsInfinity(available.Width) ? term.DesiredSize.Width + Space + text.DesiredSize.Width : available.Width,
            Children.Max(child => line - Baseline(child) + child.DesiredSize.Height));
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        if (Children is not [var term, var text]) return size;
        if (!IsSide(size.Width))
        {
            term.Arrange(new(0, 0, size.Width, term.DesiredSize.Height));
            text.Arrange(new(0, term.DesiredSize.Height, size.Width, text.DesiredSize.Height));
            return size;
        }
        var line = Math.Max(Baseline(term), Baseline(text));
        var start = IsEndAligned ? Math.Max(0, size.Width - text.DesiredSize.Width) : TermWidth + Space;
        term.Arrange(new(0, line - Baseline(term), IsEndAligned ? term.DesiredSize.Width : TermWidth, term.DesiredSize.Height));
        text.Arrange(new(start, line - Baseline(text), Math.Max(0, size.Width - start), text.DesiredSize.Height));
        CheckBaselines();
        return size;
    }
}
