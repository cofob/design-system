using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>The options of RadioButtons in columns. A row is as high as its own options, and not as the largest one.</summary>
public sealed partial class CfRadioLayout : NonVirtualizingLayout
{
    static DependencyProperty Register(string name, Type type, object defaultValue) => DependencyProperty.Register(
        name, type, typeof(CfRadioLayout), new(defaultValue, (target, _) => ((CfRadioLayout)target).InvalidateMeasure()));

    /// <summary>The number of columns.</summary>
    public static readonly DependencyProperty MaxColumnsProperty = Register(nameof(MaxColumns), typeof(int), 1);

    /// <summary>The space between the columns.</summary>
    public static readonly DependencyProperty ColumnSpacingProperty = Register(nameof(ColumnSpacing), typeof(double), 0d);

    /// <summary>The space between the rows.</summary>
    public static readonly DependencyProperty RowSpacingProperty = Register(nameof(RowSpacing), typeof(double), 0d);

    /// <inheritdoc cref="MaxColumnsProperty"/>
    public int MaxColumns { get => (int)GetValue(MaxColumnsProperty); set => SetValue(MaxColumnsProperty, value); }

    /// <inheritdoc cref="ColumnSpacingProperty"/>
    public double ColumnSpacing { get => (double)GetValue(ColumnSpacingProperty); set => SetValue(ColumnSpacingProperty, value); }

    /// <inheritdoc cref="RowSpacingProperty"/>
    public double RowSpacing { get => (double)GetValue(RowSpacingProperty); set => SetValue(RowSpacingProperty, value); }

    /// <inheritdoc/>
    protected override Size MeasureOverride(NonVirtualizingLayoutContext context, Size available)
    {
        foreach (var child in context.Children) child.Measure(new(available.Width, double.PositiveInfinity));
        return Layout(context, false);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(NonVirtualizingLayoutContext context, Size size)
    {
        Layout(context, true);
        return size;
    }

    /// <summary>The options go down a column first, as in the layout of WinUI.</summary>
    Size Layout(NonVirtualizingLayoutContext context, bool arrange)
    {
        var children = context.Children;
        if (children.Count == 0) return new(0, 0);
        var columns = Math.Clamp(MaxColumns, 1, children.Count);
        var rows = (children.Count + columns - 1) / columns;
        double[] heights = [.. Enumerable.Range(0, rows).Select(row => children.Where((_, index) => index % rows == row).Max(child => child.DesiredSize.Height))];
        double left = 0;
        for (var start = 0; start < children.Count; start += rows)
        {
            double top = 0, width = 0;
            for (var index = start; index < Math.Min(start + rows, children.Count); index++)
            {
                var own = children[index].DesiredSize;
                if (arrange) children[index].Arrange(new(left, top, own.Width, heights[index - start]));
                top += heights[index - start] + RowSpacing;
                width = Math.Max(width, own.Width);
            }
            left += width + ColumnSpacing;
        }
        return new(left - ColumnSpacing, heights.Sum() + RowSpacing * (rows - 1));
    }
}
