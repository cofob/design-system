using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>A small line without axes, for a table or next to a number. Cf.Tone sets the color, which is the accent color by default. For axes and values, use CfLineChart.</summary>
public sealed partial class CfSparkline : Control, ICfLook
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfSparkline), new(value, (target, _) => ((CfSparkline)target).Update()));

    /// <summary>The values. A value without a number, <see cref="double.NaN"/>, makes a gap.</summary>
    public static readonly DependencyProperty ValuesProperty = Register(nameof(Values), typeof(IReadOnlyList<double>), null);

    /// <summary>What the line shows, in one sentence. It is the name for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    /// <summary>The value at the bottom. Without it, it is the smallest value.</summary>
    public static readonly DependencyProperty MinimumProperty = Register(nameof(Minimum), typeof(double), double.NaN);

    /// <summary>The value at the top. Without it, it is the largest value.</summary>
    public static readonly DependencyProperty MaximumProperty = Register(nameof(Maximum), typeof(double), double.NaN);

    /// <summary>Fills the space under the line.</summary>
    public static readonly DependencyProperty HasAreaProperty = Register(nameof(HasArea), typeof(bool), false);

    /// <summary>Creates the line.</summary>
    public CfSparkline()
    {
        DefaultStyleKey = typeof(CfSparkline);
        Loaded += (_, _) => Update();
        SizeChanged += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<double>? Values { get => (IReadOnlyList<double>?)GetValue(ValuesProperty); set => SetValue(ValuesProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value ?? ""); }
    public double Minimum { get => (double)GetValue(MinimumProperty); set => SetValue(MinimumProperty, value); }
    public double Maximum { get => (double)GetValue(MaximumProperty); set => SetValue(MaximumProperty, value); }
    public bool HasArea { get => (bool)GetValue(HasAreaProperty); set => SetValue(HasAreaProperty, value); }
#pragma warning restore CS1591

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label, AutomationControlType.Image);

    void ICfLook.UpdateLook() => Update();

    /// <summary>The parts of the line between the gaps, in a field of this size.</summary>
    internal static List<List<Point>> Runs(IReadOnlyList<double> values, double minimum, double maximum, Size size)
    {
        var numbers = values.Where(double.IsFinite);
        var low = double.IsNaN(minimum) ? numbers.DefaultIfEmpty().Min() : minimum;
        var high = double.IsNaN(maximum) ? numbers.DefaultIfEmpty().Max() : maximum;
        // The web has a field with a height of 32 and a space of 2 at the edges.
        var padding = size.Height / 16;
        List<List<Point>> runs = [];
        var open = false;
        for (var index = 0; index < values.Count; index++)
        {
            if (!double.IsFinite(values[index]))
            {
                open = false;
                continue;
            }
            if (!open) runs.Add([]);
            open = true;
            var part = high > low ? Math.Clamp((values[index] - low) / (high - low), 0, 1) : 0.5;
            runs[^1].Add(new(
                values.Count > 1 ? (double)index / (values.Count - 1) * size.Width : size.Width / 2,
                size.Height - padding - part * (size.Height - 2 * padding)));
        }
        return runs;
    }

    void Update()
    {
        if (GetTemplateChild("Place") is not Canvas place) return;
        place.Children.Clear();
        if (Values is not { Count: > 0 } values || ActualWidth == 0) return;
        var color = Cf.GetTone(this) is var tone and not CfTone.Default ? CfTones.Chart(tone) : CfColor.Accent;
        foreach (var run in Runs(values, Minimum, Maximum, new(ActualWidth, ActualHeight)))
        {
            if (run.Count == 1)
            {
                place.Children.Add(CfDraw.Dot(run[0], 5).SetBrush(Shape.FillProperty, color));
                continue;
            }
            if (HasArea)
            {
                var area = CfDraw.Area(run, ActualHeight);
                area.Opacity = 0.16;
                place.Children.Add(area.SetBrush(Shape.FillProperty, color));
            }
            var line = CfDraw.Line(run, 2);
            line.StrokeStartLineCap = line.StrokeEndLineCap = PenLineCap.Round;
            place.Children.Add(line.SetBrush(Shape.StrokeProperty, color));
        }
    }
}

/// <summary>The shapes of the charts.</summary>
static class CfDraw
{
    public static Polyline Line(IList<Point> points, double width)
    {
        var line = new Polyline { StrokeThickness = width, StrokeLineJoin = PenLineJoin.Round };
        foreach (var point in points) line.Points.Add(point);
        return line;
    }

    /// <summary>The space between a line and a height.</summary>
    public static Polygon Area(IReadOnlyList<Point> points, double bottom)
    {
        var area = new Polygon();
        area.Points.Add(new(points[0].X, bottom));
        foreach (var point in points) area.Points.Add(point);
        area.Points.Add(new(points[^1].X, bottom));
        return area;
    }

    public static Ellipse Dot(Point center, double size) => Place(new Ellipse { Width = size, Height = size }, center.X - size / 2, center.Y - size / 2);

    public static T Place<T>(T element, double left, double top) where T : UIElement
    {
        Canvas.SetLeft(element, left);
        Canvas.SetTop(element, top);
        return element;
    }
}
