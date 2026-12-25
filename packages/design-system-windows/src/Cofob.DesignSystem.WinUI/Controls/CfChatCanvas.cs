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

    /// <summary>The rows of each grid.</summary>
    readonly List<Line>[] rows = [.. grids.Select(_ => new List<Line>())];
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
        if (size != drawn) Draw(size);
        foreach (var child in Children) child.Arrange(new(default, size));
        return size;
    }

    /// <summary>
    /// Each row is a line with dashes of no length and round ends. The rows end at the edges, because a picture of the window
    /// also has the space of the parts that a clip hides.
    /// </summary>
    void Draw(Size size)
    {
        drawn = size;
        foreach (var ((step, start, color), lines) in grids.Zip(rows))
        {
            var count = (int)Math.Max(0, Math.Ceiling((size.Height - start.Y) / step));
            while (lines.Count > count)
            {
                Children.Remove(lines[^1]);
                lines.RemoveAt(lines.Count - 1);
            }
            while (lines.Count < count)
            {
                var y = start.Y + lines.Count * step;
                var line = new Line
                {
                    X1 = start.X,
                    Y1 = y,
                    Y2 = y,
                    StrokeThickness = Dot,
                    StrokeDashArray = [0, step / Dot],
                    StrokeDashCap = PenLineCap.Round,
                    StrokeStartLineCap = PenLineCap.Round,
                };
                lines.Add(line);
                Children.Add(line.SetBrush(Shape.StrokeProperty, color));
            }
            foreach (var line in lines)
            {
                line.X2 = Math.Max(start.X, size.Width);
                line.Measure(size);
            }
        }
    }
}
