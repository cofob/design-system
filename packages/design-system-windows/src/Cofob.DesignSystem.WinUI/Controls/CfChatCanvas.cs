using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>Two grids of dots behind the messages of a <see cref="CfChatThread"/>.</summary>
public sealed partial class CfChatCanvas : Panel
{
    const double Dot = 2.5;

    /// <summary>The distance between the dots, the place of the first one, and the color.</summary>
    static readonly (double Step, Point Start, CfColor Color)[] grids =
        [(28, new(5.6, 8.4), CfColor.ChatDot), (36, new(28.8, 25.2), CfColor.ChatDotSoft)];

    Size drawn;

    /// <summary>Creates the background.</summary>
    public CfChatCanvas() => IsHitTestVisible = false;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        foreach (var child in Children) child.Measure(drawn);
        return default;
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        // Each row is a line with dashes of no length and round ends.
        if (size.Width > drawn.Width || size.Height > drawn.Height)
        {
            drawn = new(Math.Max(drawn.Width, size.Width + 200), Math.Max(drawn.Height, size.Height + 200));
            Children.Clear();
            foreach (var (step, start, color) in grids)
            {
                for (var y = start.Y; y < drawn.Height; y += step)
                {
                    var line = new Line
                    {
                        X1 = start.X,
                        Y1 = y,
                        X2 = drawn.Width,
                        Y2 = y,
                        StrokeThickness = Dot,
                        StrokeDashArray = [0, step / Dot],
                        StrokeDashCap = PenLineCap.Round,
                        StrokeStartLineCap = PenLineCap.Round,
                    };
                    Children.Add(line.SetBrush(Shape.StrokeProperty, color));
                    line.Measure(drawn);
                }
            }
        }
        foreach (var child in Children) child.Arrange(new(default, drawn));
        return size;
    }
}
