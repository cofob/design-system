using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>The position of the children across the direction of a layout.</summary>
public enum CfAlign
{
    /// <summary>At the top.</summary>
    Start,

    /// <summary>In the middle.</summary>
    Center,

    /// <summary>At the bottom.</summary>
    End,

    /// <summary>All children have the same height.</summary>
    Stretch,

    /// <summary>The first lines of text are on one line. In a CfGrid it is the same as Start.</summary>
    Baseline,
}

/// <summary>The position of the children in the direction of a layout.</summary>
public enum CfJustify
{
    /// <summary>At the start.</summary>
    Start,

    /// <summary>In the middle.</summary>
    Center,

    /// <summary>At the end.</summary>
    End,

    /// <summary>The first child is at the start and the last one is at the end.</summary>
    Between,
}

/// <summary>The common part of the panels: a gap that follows the density.</summary>
public abstract partial class CfPanel : Panel
{
    /// <summary>The space between the children.</summary>
    public static readonly DependencyProperty GapProperty =
        DependencyProperty.Register(nameof(Gap), typeof(CfGap), typeof(CfPanel), new(CfGap.Md, Invalidate));

    /// <summary>The vertical position of the children in a row.</summary>
    public static readonly DependencyProperty AlignProperty =
        DependencyProperty.Register(nameof(Align), typeof(object), typeof(CfPanel), new(null, Invalidate));

    /// <summary>Creates the panel.</summary>
    protected CfPanel() => ActualThemeChanged += (_, _) => InvalidateMeasure();

    /// <inheritdoc cref="GapProperty"/>
    public CfGap Gap { get => (CfGap)GetValue(GapProperty); set => SetValue(GapProperty, value); }

    /// <inheritdoc cref="AlignProperty"/>
    public CfAlign Align { get => (CfAlign)(GetValue(AlignProperty) ?? DefaultAlign); set => SetValue(AlignProperty, value); }

    /// <summary>The position if Align has no value.</summary>
    protected abstract CfAlign DefaultAlign { get; }

    /// <summary>The children that take a place.</summary>
    protected IEnumerable<UIElement> Shown => Children.Where(child => child.Visibility == Visibility.Visible);

    /// <summary>Measures the panel again after a change of a property.</summary>
    protected static void Invalidate(DependencyObject target, DependencyPropertyChangedEventArgs args) =>
        ((UIElement)target).InvalidateMeasure();

    /// <summary>The offset and the height of a child in a row.</summary>
    protected (double Top, double Height) Place(UIElement child, double row, double rowBaseline) => Align switch
    {
        CfAlign.Center => ((row - child.DesiredSize.Height) / 2, child.DesiredSize.Height),
        CfAlign.End => (row - child.DesiredSize.Height, child.DesiredSize.Height),
        CfAlign.Stretch => (0, row),
        CfAlign.Baseline => (Math.Max(0, rowBaseline - Baseline(child)), child.DesiredSize.Height),
        _ => (0, child.DesiredSize.Height),
    };

    readonly Dictionary<UIElement, double> lines = [];
    int attempts;

    /// <summary>The distance from the top of a child to the line of its first text, at the time of the last Measure.</summary>
    protected double Baseline(UIElement child)
    {
        if (!lines.TryGetValue(child, out var line)) lines[child] = line = ReadBaseline(child);
        return line;
    }

    /// <summary>Call it at the start of Measure.</summary>
    protected void ForgetBaselines() => lines.Clear();

    /// <summary>
    /// Call it at the end of Arrange. A text has no position in its control before the first Arrange, so the first Measure can
    /// be wrong. The panel then does it again.
    /// </summary>
    protected void CheckBaselines()
    {
        if (lines.All(line => Math.Abs(ReadBaseline(line.Key) - line.Value) < 0.5)) attempts = 0;
        else if (attempts++ < 3) DispatcherQueue.TryEnqueue(InvalidateMeasure);
    }

    static double ReadBaseline(UIElement child)
    {
        if (child is TextBlock text) return text.Margin.Top + text.BaselineOffset;
        var first = FirstText(child);
        if (first is null) return child.DesiredSize.Height;
        try
        {
            return first.TransformToVisual(child).TransformPoint(new(0, 0)).Y + first.BaselineOffset;
        }
        catch (ArgumentException)
        {
            return child.DesiredSize.Height;
        }

        static TextBlock? FirstText(DependencyObject root)
        {
            for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
            {
                var next = VisualTreeHelper.GetChild(root, index);
                if ((next as TextBlock ?? FirstText(next)) is { } found) return found;
            }
            return null;
        }
    }
}

/// <summary>Puts controls in one line and continues on the next line if there is no space.</summary>
public sealed partial class CfInline : CfPanel
{
    /// <summary>The horizontal position of the children.</summary>
    public static readonly DependencyProperty JustifyProperty =
        DependencyProperty.Register(nameof(Justify), typeof(CfJustify), typeof(CfInline), new(CfJustify.Start, Invalidate));

    /// <summary>Without it, all children stay in one line, and the widest one gets smaller.</summary>
    public static readonly DependencyProperty IsWrappingProperty =
        DependencyProperty.Register(nameof(IsWrapping), typeof(bool), typeof(CfInline), new(true, Invalidate));

    /// <summary>The child takes the free space of a line that does not wrap.</summary>
    public static readonly DependencyProperty GrowProperty =
        DependencyProperty.RegisterAttached("Grow", typeof(bool), typeof(CfInline), new(false));

    /// <inheritdoc cref="JustifyProperty"/>
    public CfJustify Justify { get => (CfJustify)GetValue(JustifyProperty); set => SetValue(JustifyProperty, value); }

    /// <inheritdoc cref="IsWrappingProperty"/>
    public bool IsWrapping { get => (bool)GetValue(IsWrappingProperty); set => SetValue(IsWrappingProperty, value); }

#pragma warning disable CS1591 // The properties have the documentation.
    public static bool GetGrow(UIElement element) => (bool)element.GetValue(GrowProperty);
    public static void SetGrow(UIElement element, bool value) => element.SetValue(GrowProperty, value);
#pragma warning restore CS1591

    /// <inheritdoc/>
    protected override CfAlign DefaultAlign => CfAlign.Center;

    double Space => CfResources.Number(this, Cf.InlineGapKey(Gap));

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        ForgetBaselines();
        var children = Shown.ToArray();
        foreach (var child in children) child.Measure(new(IsWrapping ? available.Width : double.PositiveInfinity, double.PositiveInfinity));
        if (!IsWrapping && children.Length > 0 && !double.IsInfinity(available.Width))
        {
            var flexible = children.FirstOrDefault(GetGrow) ?? children.MaxBy(child => child.DesiredSize.Width)!;
            var others = children.Where(child => child != flexible).Sum(child => child.DesiredSize.Width) + Space * (children.Length - 1);
            if (GetGrow(flexible) || others + flexible.DesiredSize.Width > available.Width)
            {
                flexible.Measure(new(Math.Max(0, available.Width - others), double.PositiveInfinity));
            }
        }
        var rows = Rows(available.Width).ToArray();
        var grows = !IsWrapping && children.Any(GetGrow) || Justify == CfJustify.Between;
        return new(
            grows && !double.IsInfinity(available.Width) ? available.Width : rows.Select(RowWidth).DefaultIfEmpty().Max(),
            rows.Sum(row => RowHeight(row).Height) + Space * Math.Max(0, rows.Length - 1));
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        double top = 0;
        foreach (var row in Rows(size.Width))
        {
            var (height, baseline) = RowHeight(row);
            var free = Math.Max(0, size.Width - RowWidth(row));
            var growing = IsWrapping ? null : row.FirstOrDefault(GetGrow);
            var left = growing is not null ? 0 : Justify switch { CfJustify.Center => free / 2, CfJustify.End => free, _ => 0 };
            var between = growing is null && Justify == CfJustify.Between && row.Count > 1 ? free / (row.Count - 1) : 0;
            foreach (var child in row)
            {
                var width = child.DesiredSize.Width + (child == growing ? free : 0);
                var (offset, own) = Place(child, height, baseline);
                child.Arrange(new(left, top + offset, width, own));
                left += width + Space + between;
            }
            top += height + Space;
        }
        CheckBaselines();
        return size;
    }

    double RowWidth(List<UIElement> row) => row.Sum(child => child.DesiredSize.Width) + Space * (row.Count - 1);

    (double Height, double Baseline) RowHeight(List<UIElement> row)
    {
        if (Align != CfAlign.Baseline) return (row.Max(child => child.DesiredSize.Height), 0);
        var baseline = row.Max(Baseline);
        return (row.Max(child => baseline - Baseline(child) + child.DesiredSize.Height), baseline);
    }

    IEnumerable<List<UIElement>> Rows(double available)
    {
        List<UIElement> row = [];
        double width = 0;
        foreach (var child in Shown)
        {
            // Rounding to pixels must not start a new row.
            if (IsWrapping && row.Count > 0 && width + child.DesiredSize.Width > available + 0.5)
            {
                yield return row;
                row = [];
                width = 0;
            }
            row.Add(child);
            width += child.DesiredSize.Width + Space;
        }
        if (row.Count > 0) yield return row;
    }
}

/// <summary>Puts the children in equal columns. The number of columns follows the width.</summary>
public sealed partial class CfGrid : CfPanel
{
    /// <summary>The largest number of columns. With 0, the children fill the row.</summary>
    public static readonly DependencyProperty ColumnsProperty =
        DependencyProperty.Register(nameof(Columns), typeof(int), typeof(CfGrid), new(0, Invalidate));

    /// <summary>The smallest width of a column. The default is 224, scaled by the density.</summary>
    public static readonly DependencyProperty MinColumnWidthProperty =
        DependencyProperty.Register(nameof(MinColumnWidth), typeof(double), typeof(CfGrid), new(double.NaN, Invalidate));

    /// <inheritdoc cref="ColumnsProperty"/>
    public int Columns { get => (int)GetValue(ColumnsProperty); set => SetValue(ColumnsProperty, value); }

    /// <inheritdoc cref="MinColumnWidthProperty"/>
    public double MinColumnWidth { get => (double)GetValue(MinColumnWidthProperty); set => SetValue(MinColumnWidthProperty, value); }

    /// <inheritdoc/>
    protected override CfAlign DefaultAlign => CfAlign.Stretch;

    double Space => CfResources.Number(this, Cf.StackGapKey(Gap));

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var children = Shown.ToArray();
        if (children.Length == 0) return new(0, 0);
        var (count, width) = Layout(available.Width, children.Length);
        foreach (var child in children) child.Measure(new(width, double.PositiveInfinity));
        if (double.IsInfinity(width)) width = children.Max(child => child.DesiredSize.Width);
        var heights = children.Chunk(count).Select(row => row.Max(child => child.DesiredSize.Height)).ToArray();
        return new(
            double.IsInfinity(available.Width) ? width * count + Space * (count - 1) : available.Width,
            heights.Sum() + Space * (heights.Length - 1));
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var children = Shown.ToArray();
        if (children.Length == 0) return size;
        var (count, width) = Layout(size.Width, children.Length);
        double top = 0;
        foreach (var row in children.Chunk(count))
        {
            var height = row.Max(child => child.DesiredSize.Height);
            for (var column = 0; column < row.Length; column++)
            {
                var (offset, own) = Place(row[column], height, 0);
                row[column].Arrange(new(column * (width + Space), top + offset, width, own));
            }
            top += height + Space;
        }
        return size;
    }

    (int Count, double Width) Layout(double available, int children)
    {
        if (double.IsInfinity(available)) return (Columns > 0 ? Columns : children, double.PositiveInfinity);
        var smallest = double.IsNaN(MinColumnWidth) ? 224 * CfResources.Number(this, "CfDensityScale") : MinColumnWidth;
        var count = Math.Max(1, (int)((available + Space + 0.05) / (Math.Min(smallest, available) + Space)));
        count = Columns > 0 ? Math.Min(count, Columns) : Math.Min(count, children);
        return (count, (available - Space * (count - 1)) / count);
    }
}

/// <summary>Buttons that belong together. Set AutomationProperties.Name.</summary>
public sealed partial class CfButtonGroup : CfPanel
{
    /// <summary>The direction of the buttons.</summary>
    public static readonly DependencyProperty OrientationProperty =
        DependencyProperty.Register(nameof(Orientation), typeof(Orientation), typeof(CfButtonGroup), new(Orientation.Horizontal, Invalidate));

    /// <summary>The buttons have no space between them and one common outline.</summary>
    public static readonly DependencyProperty IsAttachedProperty =
        DependencyProperty.Register(nameof(IsAttached), typeof(bool), typeof(CfButtonGroup), new(false, Invalidate));

    /// <inheritdoc cref="OrientationProperty"/>
    public Orientation Orientation { get => (Orientation)GetValue(OrientationProperty); set => SetValue(OrientationProperty, value); }

    /// <inheritdoc cref="IsAttachedProperty"/>
    public bool IsAttached { get => (bool)GetValue(IsAttachedProperty); set => SetValue(IsAttachedProperty, value); }

    /// <inheritdoc/>
    protected override CfAlign DefaultAlign => CfAlign.Center;

    bool Vertical => Orientation == Orientation.Vertical;

    /// <summary>The borders of attached buttons lie on each other.</summary>
    double Space => IsAttached ? -1 : CfResources.Number(this, "CfSpace2");

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var children = Shown.ToArray();
        for (var index = 0; index < children.Length; index++)
        {
            if (children[index] is Control control) Round(control, index == 0, index == children.Length - 1);
            children[index].Measure(new(available.Width, double.PositiveInfinity));
        }
        if (children.Length == 0) return new(0, 0);
        var space = Space * (children.Length - 1);
        return Vertical
            ? new(children.Max(child => child.DesiredSize.Width), children.Sum(child => child.DesiredSize.Height) + space)
            : new(children.Sum(child => child.DesiredSize.Width) + space, children.Max(child => child.DesiredSize.Height));
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        double position = 0;
        foreach (var child in Shown)
        {
            var own = child.DesiredSize;
            child.Arrange(Vertical ? new(0, position, size.Width, own.Height) : new(position, 0, own.Width, size.Height));
            position += (Vertical ? own.Height : own.Width) + Space;
        }
        return size;
    }

    /// <summary>Only the outer corners of attached buttons are round.</summary>
    void Round(Control button, bool first, bool last)
    {
        if (!IsAttached)
        {
            button.ClearValue(Control.CornerRadiusProperty);
            return;
        }
        var radius = ((CornerRadius)CfResources.Find(this, "CfRadiusMd")).TopLeft;
        var (start, end) = (first ? radius : 0, last ? radius : 0);
        button.CornerRadius = Vertical ? new(start, start, end, end) : new(start, end, end, start);
        button.HorizontalAlignment = HorizontalAlignment.Stretch;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);
}

/// <summary>A group for assistive technology.</summary>
sealed partial class CfGroupPeer(
    FrameworkElement owner, Func<string?>? name = null, AutomationControlType type = AutomationControlType.Group)
    : FrameworkElementAutomationPeer(owner)
{
    /// <inheritdoc/>
    protected override AutomationControlType GetAutomationControlTypeCore() => type;

    /// <inheritdoc/>
    protected override string GetNameCore() => name is null ? base.GetNameCore() : AutomationProperties.GetName(Owner) is { Length: > 0 } own ? own : name() ?? "";
}
