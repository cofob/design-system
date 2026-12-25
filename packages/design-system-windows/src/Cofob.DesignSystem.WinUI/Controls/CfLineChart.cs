using System.Globalization;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;
using Windows.UI.ViewManagement;

namespace Cofob.DesignSystem;

/// <summary>A value of a line. Without a number for Y, the line has a gap.</summary>
/// <param name="X">The position. On an axis with times, the milliseconds of the Unix time.</param>
/// <param name="Y">The value.</param>
public readonly record struct CfLineChartPoint(double X, double? Y)
{
    /// <summary>A value of a chart with <see cref="CfLineChartXType.Time"/>.</summary>
    public CfLineChartPoint(DateTimeOffset time, double? y) : this(time.ToUnixTimeMilliseconds(), y)
    {
    }
}

/// <summary>One line of a CfLineChart.</summary>
/// <param name="Label">The name.</param>
/// <param name="Points">The values from the smallest position to the largest.</param>
/// <param name="Tone">Replaces the color that the order of the lines gives.</param>
/// <param name="HasArea">Fills the space between the line and zero.</param>
/// <param name="IsMuted">A quiet line for comparison, without a value at the cursor.</param>
public sealed record CfLineChartSeries(
    string Label, IReadOnlyList<CfLineChartPoint> Points, CfTone Tone = CfTone.Default, bool HasArea = false, bool IsMuted = false);

/// <summary>An axis of a CfLineChart.</summary>
public enum CfLineChartAxis
{
    /// <summary>The horizontal axis.</summary>
    X,

    /// <summary>The vertical axis.</summary>
    Y,
}

/// <summary>A line behind the lines of the values, or a band if it has an end.</summary>
/// <param name="Label">The name.</param>
/// <param name="From">The position on the axis.</param>
/// <param name="To">The end of a band.</param>
/// <param name="Axis">The axis of the positions.</param>
public sealed record CfLineChartReference(string Label, double From, double? To = null, CfLineChartAxis Axis = CfLineChartAxis.X)
{
    /// <summary>A line or a band of a chart with <see cref="CfLineChartXType.Time"/>.</summary>
    public CfLineChartReference(string label, DateTimeOffset from, DateTimeOffset? to = null)
        : this(label, from.ToUnixTimeMilliseconds(), to?.ToUnixTimeMilliseconds())
    {
    }
}

/// <summary>The positions of a CfLineChart.</summary>
public enum CfLineChartXType
{
    /// <summary>Numbers.</summary>
    Number,

    /// <summary>Times, as milliseconds of the Unix time.</summary>
    Time,
}

/// <summary>How the pointer moves the cursor.</summary>
public enum CfLineChartCursorMode
{
    /// <summary>The cursor follows the pointer and goes away with it.</summary>
    Hover,

    /// <summary>A press moves the cursor, and it stays.</summary>
    Press,
}

/// <summary>Lines of numbers along an axis. For a small line without axes, use CfSparkline.</summary>
public sealed partial class CfLineChart : Control
{
    static readonly UISettings settings = new();

    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfLineChart), new(value, (target, _) => ((CfLineChart)target).Update()));

    /// <summary>The lines.</summary>
    public static readonly DependencyProperty SeriesProperty = Register(nameof(Series), typeof(IReadOnlyList<CfLineChartSeries>), null);

    /// <summary>Lines and bands behind the values, such as a limit or a time of maintenance.</summary>
    public static readonly DependencyProperty ReferencesProperty = Register(nameof(References), typeof(IReadOnlyList<CfLineChartReference>), null);

    /// <summary>The name of the chart.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    /// <summary>Shows the name. Assistive technology always reads it.</summary>
    public static readonly DependencyProperty ShowLabelProperty = Register(nameof(ShowLabel), typeof(bool), true);

    /// <summary>The positions are numbers or times.</summary>
    public static readonly DependencyProperty XTypeProperty = Register(nameof(XType), typeof(CfLineChartXType), CfLineChartXType.Number);

    /// <summary>The name of the horizontal axis. It is also before the position at the cursor.</summary>
    public static readonly DependencyProperty XLabelProperty = Register(nameof(XLabel), typeof(string), "");

    /// <summary>The name of the vertical axis.</summary>
    public static readonly DependencyProperty YLabelProperty = Register(nameof(YLabel), typeof(string), "");

    /// <summary>The value at the bottom. Without it, it is zero, or a round number below the smallest value.</summary>
    public static readonly DependencyProperty MinimumProperty = Register(nameof(Minimum), typeof(double), double.NaN);

    /// <summary>The value at the top.</summary>
    public static readonly DependencyProperty MaximumProperty = Register(nameof(Maximum), typeof(double), double.NaN);

    /// <summary>The distance between two places of the cursor. Without it, the cursor goes from value to value.</summary>
    public static readonly DependencyProperty StepProperty = Register(nameof(Step), typeof(double), double.NaN);

    /// <summary>Shows the names at the lines, where there is space.</summary>
    public static readonly DependencyProperty ShowLineLabelsProperty = Register(nameof(ShowLineLabels), typeof(bool), false);

    /// <summary>The position of the cursor. Without a number, there is no cursor, and the last values are visible.</summary>
    public static readonly DependencyProperty CursorProperty = DependencyProperty.Register(
        nameof(Cursor), typeof(double), typeof(CfLineChart), new(double.NaN, (target, _) => ((CfLineChart)target).UpdateCursor()));

    /// <summary>How the pointer moves the cursor.</summary>
    public static readonly DependencyProperty CursorModeProperty =
        Register(nameof(CursorMode), typeof(CfLineChartCursorMode), CfLineChartCursorMode.Hover);

    /// <summary>The text of a value that is not there.</summary>
    public static readonly DependencyProperty EmptyTextProperty = Register(nameof(EmptyText), typeof(string), "No data");

    /// <summary>The height without the axes. Without a number, it follows the density.</summary>
    public static readonly DependencyProperty PlotHeightProperty = Register(nameof(PlotHeight), typeof(double), double.NaN);

    /// <summary>The smallest width of the vertical axis, so that charts under each other start at the same place.</summary>
    public static readonly DependencyProperty MinAxisWidthProperty = Register(nameof(MinAxisWidth), typeof(double), 0d);

    readonly List<TextBlock> values = [];
    readonly Canvas front = new();
    CfChartModel? model;
    CfChartLayout? layout;

    /// <summary>Creates the chart.</summary>
    public CfLineChart()
    {
        DefaultStyleKey = typeof(CfLineChart);
        Loaded += (_, _) => Update();
        ActualThemeChanged += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfLineChartSeries>? Series { get => (IReadOnlyList<CfLineChartSeries>?)GetValue(SeriesProperty); set => SetValue(SeriesProperty, value); }
    public IReadOnlyList<CfLineChartReference>? References { get => (IReadOnlyList<CfLineChartReference>?)GetValue(ReferencesProperty); set => SetValue(ReferencesProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value ?? ""); }
    public bool ShowLabel { get => (bool)GetValue(ShowLabelProperty); set => SetValue(ShowLabelProperty, value); }
    public CfLineChartXType XType { get => (CfLineChartXType)GetValue(XTypeProperty); set => SetValue(XTypeProperty, value); }
    public string XLabel { get => (string)GetValue(XLabelProperty); set => SetValue(XLabelProperty, value ?? ""); }
    public string YLabel { get => (string)GetValue(YLabelProperty); set => SetValue(YLabelProperty, value ?? ""); }
    public double Minimum { get => (double)GetValue(MinimumProperty); set => SetValue(MinimumProperty, value); }
    public double Maximum { get => (double)GetValue(MaximumProperty); set => SetValue(MaximumProperty, value); }
    public double Step { get => (double)GetValue(StepProperty); set => SetValue(StepProperty, value); }
    public bool ShowLineLabels { get => (bool)GetValue(ShowLineLabelsProperty); set => SetValue(ShowLineLabelsProperty, value); }
    public double Cursor
    {
        get => (double)GetValue(CursorProperty);
        set
        {
            // NaN is not equal to NaN, so a two-way x:Bind would set it without an end. It uses this property and not SetValue.
            if (!value.Equals(Cursor)) SetValue(CursorProperty, value);
        }
    }

    public CfLineChartCursorMode CursorMode { get => (CfLineChartCursorMode)GetValue(CursorModeProperty); set => SetValue(CursorModeProperty, value); }
    public string EmptyText { get => (string)GetValue(EmptyTextProperty); set => SetValue(EmptyTextProperty, value ?? ""); }
    public double PlotHeight { get => (double)GetValue(PlotHeightProperty); set => SetValue(PlotHeightProperty, value); }
    public double MinAxisWidth { get => (double)GetValue(MinAxisWidthProperty); set => SetValue(MinAxisWidthProperty, value); }
#pragma warning restore CS1591

    /// <summary>The text of a position. Without it, it is a number or a time in the language of the application.</summary>
    public Func<double, string>? FormatX { get; set => Set(ref field, value); }

    /// <summary>The text of a value.</summary>
    public Func<double, string>? FormatY { get; set => Set(ref field, value); }

    /// <summary>The time zone of the axis. The default is the zone of the computer.</summary>
    public TimeZoneInfo TimeZone { get; set => Set(ref field, value); } = TimeZoneInfo.Local;

    /// <summary>The culture of the numbers and the times. The default is the language of the application.</summary>
    public CultureInfo Culture { get; set => Set(ref field, value); } = CultureInfo.CurrentUICulture;

    /// <summary>A person moved the cursor.</summary>
    public event EventHandler? CursorChanged;

    void Set<T>(ref T field, T value)
    {
        field = value;
        Update();
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ((Canvas)GetTemplateChild("Back")).SizeChanged += (_, args) =>
        {
            if (args.NewSize.Width != args.PreviousSize.Width) Draw();
        };
        var plot = (CfPlot)GetTemplateChild("Plot");
        plot.Find = part => model is null ? 0 : model.Nearest(model.MinX + part * (model.MaxX - model.MinX));
        plot.Moved += index =>
        {
            Cursor = index is { } at && model is not null ? model.Positions[at] : double.NaN;
            CursorChanged?.Invoke(this, EventArgs.Empty);
        };
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() =>
        new CfGroupPeer(this, () => model is { Positions.Length: 0 } ? $"{Label}: {EmptyText}" : Label);

    static CfColor ColorOf(CfChartModel.Line line) => (line.Series.Tone, line.Slot % 4) switch
    {
        (not CfTone.Default, _) or (_, null) => CfTones.Chart(line.Series.Tone),
        (_, 0) => CfColor.Accent,
        (_, 1) => CfColor.Series2,
        (_, 2) => CfColor.Series3,
        _ => CfColor.Series4,
    };

    /// <summary>The color and the dash together are different for eight lines. The numbers are for a width of 2.</summary>
    static DoubleCollection? DashOf(CfChartModel.Line line) => (line.Slot % 8) switch
    {
        1 or 6 => [3.5, 1.5],
        2 or 4 => [1, 1.5],
        3 or 5 => [4.5, 1.5, 1, 1.5],
        _ => null,
    };

    static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;

    double Number(string key) => CfResources.Number(this, key);

    void Update()
    {
        if (GetTemplateChild("Plot") is not CfPlot plot) return;
        model = new CfChartModel
        {
            Series = Series ?? Array.Empty<CfLineChartSeries>(),
            References = References ?? Array.Empty<CfLineChartReference>(),
            XType = XType,
            FormatX = FormatX,
            FormatY = FormatY,
            XLabel = XLabel,
            EmptyText = EmptyText,
            MinY = Minimum,
            MaxY = Maximum,
            Step = Step,
            Culture = Culture,
            TimeZone = TimeZone,
        }.Prepare();
        var hasData = model.Positions.Length > 0;
        Fill("LabelText", Label, ShowLabel);
        Fill("YLabelText", YLabel, YLabel.Length > 0);
        Fill("XLabelText", XLabel, XLabel.Length > 0);
        plot.Label = Label;
        plot.Count = model.Positions.Length;
        plot.Stays = CursorMode == CfLineChartCursorMode.Press;
        plot.Visibility = Show(hasData);

        // Without the name, the legend and the position are in one row.
        var legend = (CfInline)GetTemplateChild("Legend");
        legend.Visibility = Show(hasData);
        Grid.SetRow(legend, ShowLabel ? 1 : 0);
        Grid.SetColumnSpan(legend, ShowLabel ? 2 : 1);
        if (ShowLabel) legend.SetResource(MarginProperty, "CfSpace2", space => new Thickness(0, (double)space, 0, 0));
        else legend.ClearResource(MarginProperty);
        ((UIElement)GetTemplateChild("Head")).Visibility = Show(ShowLabel || hasData);
        legend.Children.Clear();
        values.Clear();
        if (hasData)
        {
            foreach (var line in model.Read) legend.Children.Add(Entry(line));
        }
        Draw();

        void Fill(string part, string text, bool isVisible)
        {
            var block = (TextBlock)GetTemplateChild(part);
            block.Text = text;
            block.Visibility = Show(isVisible);
        }
    }

    /// <summary>The name of a line with its color, and its value at the cursor.</summary>
    Grid Entry(CfChartModel.Line line)
    {
        var key = CfDraw.Line([new(1, 4), new(23, 4)], 2);
        (key.Width, key.Height, key.VerticalAlignment) = (24, 8, VerticalAlignment.Center);
        key.StrokeDashArray = DashOf(line);
        key.SetBrush(Shape.StrokeProperty, ColorOf(line));
        var (font, height) = (Number("CfFontSm"), Number("CfLineSm"));
        var name = Text(line.Series.Label, font, height, CfColor.TextMuted);
        name.TextWrapping = TextWrapping.Wrap;
        var value = Text(model!.LongestValue(line), font, height, CfColor.TextStrong);
        value.FontWeight = FontWeights.SemiBold;
        value.MinWidth = Math.Ceiling(Measure(value));
        values.Add(value);
        var entry = new Grid
        {
            ColumnDefinitions = { new() { Width = GridLength.Auto }, new() { Width = new(1, GridUnitType.Star) }, new() { Width = GridLength.Auto } },
            Children = { key, name, value },
        };
        Grid.SetColumn(name, 1);
        Grid.SetColumn(value, 2);
        return entry.SetResource(Grid.ColumnSpacingProperty, "CfSpace2");
    }

    TextBlock Text(string text, double font, double line, CfColor color)
    {
        var block = new TextBlock
        {
            Text = text,
            FontFamily = FontFamily,
            FontSize = font,
            LineHeight = line,
            LineStackingStrategy = LineStackingStrategy.BlockLineHeight,
        };
        Typography.SetNumeralAlignment(block, FontNumeralAlignment.Tabular);
        return block.SetBrush(TextBlock.ForegroundProperty, color);
    }

    static double Measure(TextBlock text)
    {
        text.Measure(new(double.PositiveInfinity, double.PositiveInfinity));
        return text.DesiredSize.Width;
    }

    void Draw()
    {
        if (model is null || GetTemplateChild("Back") is not Canvas { ActualWidth: > 0 } back) return;
        var font = Number("CfFontXs");
        var gap = Number("CfSpace2");
        var height = double.IsNaN(PlotHeight) ? 256 * Number("CfDensityScale") : PlotHeight;
        Dictionary<string, double> widths = [];
        double Width(string text) => widths.TryGetValue(text, out var width) ? width : widths[text] = Measure(Small(text, CfColor.TextMuted));
        layout = new(model, back.ActualWidth, height, MinAxisWidth, gap, font * settings.TextScaleFactor, ShowLineLabels, Width);
        back.Children.Clear();
        back.Height = layout.Height;
        var (left, right) = (layout.Left, back.ActualWidth);
        foreach (var (y, text) in layout.YTicks)
        {
            Add(new Rectangle { Width = Math.Max(0, right - left), Height = 1 }.SetBrush(Shape.FillProperty, CfColor.Border), left, y);
            Add(Small(text, CfColor.TextMuted), left - gap - Width(text), y - layout.Row / 2);
        }
        foreach (var tick in layout.XTicks) Add(Small(tick.Text, CfColor.TextMuted), tick.Left, layout.TicksTop);
        foreach (var reference in layout.References) back.Children.Add(Mark(reference));

        var (areas, lines) = (Layer(0), Layer(1));
        // The quiet lines are behind the others.
        foreach (var line in model.Lines.OrderBy(line => line.Slot is not null))
        {
            var color = ColorOf(line);
            foreach (var run in layout.Runs(line.Series))
            {
                if (run.Count == 1)
                {
                    lines.Children.Add(CfDraw.Dot(run[0], 5).SetBrush(Shape.FillProperty, color));
                    continue;
                }
                if (line.Series.HasArea)
                {
                    var area = CfDraw.Area(run, layout.Baseline);
                    area.Opacity = 0.12;
                    areas.Children.Add(area.SetBrush(Shape.FillProperty, color));
                }
                var drawn = CfDraw.Line(run, line.Slot is null ? 1 : 2);
                drawn.StrokeDashArray = DashOf(line);
                lines.Children.Add(drawn.SetBrush(Shape.StrokeProperty, color));
            }
        }
        back.Children.Add(areas);
        back.Children.Add(lines);
        foreach (var name in layout.Names) AddWithHalo(name.Text, name.Place, name.IsMuted ? CfColor.TextMuted : CfColor.TextStrong, FontWeights.Medium);
        foreach (var reference in layout.References)
        {
            if (reference.Axis == CfLineChartAxis.Y) AddWithHalo(reference.Text, reference.TextPlace, CfColor.Text, FontWeights.Normal);
            else Add(Small(reference.Text, CfColor.Text), reference.TextPlace.X, reference.TextPlace.Y);
        }
        if (model.Positions.Length == 0)
        {
            var text = Text(EmptyText, Number("CfFontSm"), Number("CfLineSm"), CfColor.TextMuted);
            var width = Measure(text);
            Add(text, (left + right - width) / 2, (layout.Top + layout.Bottom - text.DesiredSize.Height) / 2);
        }
        back.Children.Add(front);
        var plot = (CfPlot)GetTemplateChild("Plot");
        plot.Margin = new(left, layout.Top, 0, 0);
        plot.Height = height;
        UpdateCursor();

        TextBlock Small(string text, CfColor color)
        {
            var block = Text(text, font, 1.5 * font, color);
            // The field over the chart has all values for assistive technology.
            AutomationProperties.SetAccessibilityView(block, AccessibilityView.Raw);
            return block;
        }

        void Add(UIElement element, double x, double y) => back.Children.Add(CfDraw.Place(element, x, y));

        // Copies in the color of the page keep the text readable over a line.
        void AddWithHalo(string text, Point place, CfColor color, Windows.UI.Text.FontWeight weight)
        {
            for (var index = 0; index <= 8; index++)
            {
                var isCopy = index < 8;
                var block = Small(text, isCopy ? CfColor.Canvas : color);
                block.FontWeight = weight;
                var angle = index * Math.PI / 4;
                Add(block, place.X + (isCopy ? 1.5 * Math.Cos(angle) : 0), place.Y + (isCopy ? 1.5 * Math.Sin(angle) : 0));
            }
        }

        Canvas Layer(double reach) => new()
        {
            Clip = new() { Rect = new(left - reach, layout.Top - reach, Math.Max(0, right - left) + 2 * reach, height + 2 * reach) },
        };
    }

    static Shape Mark(CfChartLayout.Reference reference)
    {
        var area = reference.Area;
        if (reference.IsBand)
        {
            // A contrast theme has no half colors.
            var isContrast = CfResources.IsHighContrast;
            var band = new Rectangle { Width = area.Width, Height = area.Height, Opacity = isContrast ? 1 : 0.12, StrokeThickness = 1 };
            band.SetBrush(isContrast ? Shape.StrokeProperty : Shape.FillProperty, CfColor.TextSubtle);
            return CfDraw.Place(band, area.X, area.Y);
        }
        var isX = reference.Axis == CfLineChartAxis.X;
        return new Line
        {
            X1 = area.X,
            Y1 = area.Y,
            X2 = isX ? area.X : area.X + area.Width,
            Y2 = isX ? area.Y + area.Height : area.Y,
            StrokeThickness = 1.5,
            StrokeDashArray = [2.5, 2],
        }.SetBrush(Shape.StrokeProperty, CfColor.TextSubtle);
    }

    void UpdateCursor()
    {
        if (model is null || layout is null || GetTemplateChild("Plot") is not CfPlot plot) return;
        front.Children.Clear();
        var (isActive, at, text, read, sentence) = model.At(Cursor);
        ((TextBlock)GetTemplateChild("PositionText")).Text = text;
        if (model.Positions.Length == 0) return;
        for (var index = 0; index < Math.Min(values.Count, read.Length); index++) values[index].Text = read[index].Text;
        plot.Describe(model.Nearest(at), sentence);
        var x = layout.X(at);
        if (isActive)
        {
            var line = new Rectangle { Width = 1, Height = layout.Bottom - layout.Top }.SetBrush(Shape.FillProperty, CfColor.TextStrong);
            front.Children.Add(CfDraw.Place(line, x - 0.5, layout.Top));
        }
        foreach (var value in read)
        {
            if (value.Number is not { } number || !layout.Contains(number)) continue;
            var marker = CfDraw.Dot(new(x, layout.Y(number)), 12);
            marker.StrokeThickness = 2;
            marker.SetBrush(Shape.StrokeProperty, CfColor.Canvas);
            front.Children.Add(marker.SetBrush(Shape.FillProperty, ColorOf(value.Line)));
        }
    }
}
