using System.Globalization;
using System.Text.RegularExpressions;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>What a CfLineChart shows. It needs no window.</summary>
sealed class CfChartModel
{
    public const double Day = 24 * 60 * 60 * 1000;

    public IReadOnlyList<CfLineChartSeries> Series { get; init; } = Array.Empty<CfLineChartSeries>();
    public IReadOnlyList<CfLineChartReference> References { get; init; } = Array.Empty<CfLineChartReference>();
    public CfLineChartXType XType { get; init; }
    public Func<double, string>? FormatX { get; init; }
    public Func<double, string>? FormatY { get; init; }
    public string XLabel { get; init; } = "";
    public string EmptyText { get; init; } = "No data";
    public double MinY { get; init; } = double.NaN;
    public double MaxY { get; init; } = double.NaN;
    public double Step { get; init; } = double.NaN;
    public CultureInfo Culture { get; init; } = CultureInfo.CurrentUICulture;
    public TimeZoneInfo TimeZone { get; init; } = TimeZoneInfo.Local;

    /// <summary>One line with the number of its color and its dash. A muted line has none.</summary>
    public sealed record Line(CfLineChartSeries Series, int? Slot);

    /// <summary>The value of a line at the cursor.</summary>
    public sealed record Value(Line Line, double? Number, string Text);

    public IReadOnlyList<Line> Lines { get; private set; } = Array.Empty<Line>();

    /// <summary>The lines with a value at the cursor.</summary>
    public IReadOnlyList<Line> Read { get; private set; } = Array.Empty<Line>();

    /// <summary>The places of the cursor.</summary>
    public double[] Positions { get; private set; } = [];

    public double MinX { get; private set; }
    public double MaxX { get; private set; }
    double low = double.PositiveInfinity;
    double high = double.NegativeInfinity;
    Func<double, string> formatPosition = _ => "";
    Func<double, string> formatValue = _ => "";

    public CfChartModel Prepare()
    {
        var slot = 0;
        Lines = Series.Select(series => new Line(series, series.IsMuted ? null : slot++)).ToArray();
        Read = Lines.Where(line => line.Slot is not null).ToArray() is { Length: > 0 } active ? active : Lines;
        (MinX, MaxX) = (double.PositiveInfinity, double.NegativeInfinity);
        foreach (var point in Series.SelectMany(series => series.Points))
        {
            (MinX, MaxX) = (Math.Min(MinX, point.X), Math.Max(MaxX, point.X));
            if (HasValue(point)) Include(point.Y!.Value);
        }
        var isEmpty = MinX > MaxX;
        if (isEmpty) MinX = MaxX = 0;
        foreach (var reference in References.Where(reference => reference.Axis == CfLineChartAxis.Y))
        {
            Include(reference.From);
            if (reference.To is { } to) Include(to);
        }
        Positions = isEmpty ? [] : Places();
        formatValue = FormatY ?? Number;
        formatPosition = FormatX ?? (XType == CfLineChartXType.Number ? Number : TimeFormat());
        return this;

        void Include(double value) => (low, high) = (Math.Min(low, value), Math.Max(high, value));
        string Number(double value) => CfFormat.Number(value, "#,##0.###", Culture);
    }

    public static bool HasValue(CfLineChartPoint point) => point.Y is { } value && double.IsFinite(value);

    double[] Places()
    {
        if (!(Step > 0)) return Read.SelectMany(line => line.Series.Points).Select(point => point.X).Distinct().Order().ToArray();
        var count = (int)Math.Floor((MaxX - MinX) / Step + 1e-9);
        // The rounding must not move a place out of the chart.
        var places = Enumerable.Range(0, count + 1).Select(index => Math.Clamp(Clean(MinX + index * Step), MinX, MaxX)).ToList();
        if (MaxX - places[^1] > Step * 1e-6) places.Add(MaxX);
        return places.ToArray();
    }

    /// <summary>The limits of the vertical axis and the values with a line.</summary>
    public (double Min, double Max, List<double> Ticks) Scale(int parts)
    {
        // Values start at zero, unless some are below it.
        var min = double.IsNaN(MinY) ? Math.Min(0, low) : MinY;
        var max = double.IsNaN(MaxY) ? Math.Max(min < 0 ? 0 : min, high) : MaxY;
        if (!double.IsFinite(min)) min = 0;
        if (!double.IsFinite(max) || max <= min) max = min + 1;
        var step = NiceStep((max - min) / Math.Clamp(parts, 1, 6));
        if (double.IsNaN(MinY)) min = Clean(Math.Floor(min / step + 1e-9) * step);
        if (double.IsNaN(MaxY)) max = Clean(Math.Ceiling(max / step - 1e-9) * step);
        return (min, max, Multiples(min, max, step));
    }

    /// <summary>The nearest place of the cursor.</summary>
    public int Nearest(double x)
    {
        var index = Last(Positions.Length, place => Positions[place], x);
        if (index < 0) return 0;
        return index + 1 < Positions.Length && Positions[index + 1] - x < x - Positions[index] ? index + 1 : index;
    }

    /// <summary>The last of some sorted values that is not greater than x, or -1.</summary>
    static int Last(int count, Func<int, double> read, double x)
    {
        var (start, end) = (0, count);
        while (start < end)
        {
            var middle = (start + end) / 2;
            if (read(middle) <= x) start = middle + 1;
            else end = middle;
        }
        return start - 1;
    }

    public string FormatValue(double? value) => value is { } number && double.IsFinite(number) ? formatValue(Clean(number)) : EmptyText;

    public string FormatPosition(double x) => formatPosition(x);

    /// <summary>The text at the cursor, the values, and both in one sentence. Without a cursor in the chart, it is the last place.</summary>
    public (bool IsActive, double At, string Text, Value[] Values, string Sentence) At(double cursor)
    {
        var isActive = Positions.Length > 0 && cursor >= MinX && cursor <= MaxX;
        var at = isActive ? cursor : Positions.LastOrDefault();
        var text = Positions.Length == 0 ? "" : $"{XLabel} {FormatPosition(at)}".Trim();
        var values = Read.Select(line =>
        {
            var number = ValueAt(line.Series.Points, at);
            return new Value(line, number, FormatValue(number));
        }).ToArray();
        return (isActive, at, text, values, $"{text}: {string.Join(", ", values.Select(value => $"{value.Line.Series.Label} {value.Text}"))}");
    }

    /// <summary>The value between two points, or nothing in a gap.</summary>
    static double? ValueAt(IReadOnlyList<CfLineChartPoint> points, double x)
    {
        var index = Last(points.Count, place => points[place].X, x);
        if (index < 0 || !HasValue(points[index])) return null;
        var before = points[index];
        if (before.X == x) return before.Y;
        if (index + 1 == points.Count || !HasValue(points[index + 1])) return null;
        var next = points[index + 1];
        return before.Y + (x - before.X) / (next.X - before.X) * (next.Y - before.Y);
    }

    /// <summary>The longest text of a line, so that the legend does not move. 200 values are enough to find it.</summary>
    public string LongestValue(Line line)
    {
        var points = line.Series.Points;
        var step = Math.Max(1, (int)Math.Ceiling(points.Count / 200d));
        return points.Where((_, index) => index % step == 0 || index == points.Count - 1).Select(point => FormatValue(point.Y))
            .DefaultIfEmpty("").MaxBy(text => text.Length)!;
    }

    double Offset(double time) => TimeZone.GetUtcOffset(DateTimeOffset.FromUnixTimeMilliseconds((long)time)).TotalMilliseconds;

    DateTime Local(double time) => DateTime.UnixEpoch.AddMilliseconds(time + Offset(time));

    /// <summary>The pattern of a date without the day of the week and with a short month.</summary>
    static string Short(string pattern) => Regex.Replace(pattern, @"[\s,،]*dddd[\s,،]*", "").Replace("MMMM", "MMM");

    Func<double, string> TimeFormat()
    {
        var format = Culture.DateTimeFormat;
        var date = Short(format.LongDatePattern);
        if (Positions.Length > 0 && Positions.All(time => (time + Offset(time)) % Day == 0)) return time => Local(time).ToString(date, Culture);
        if (MaxX - MinX <= 300 * Day) date = Short(format.MonthDayPattern);
        return time => $"{Local(time).ToString(date, Culture)}, {Local(time).ToString("t", Culture)}";
    }

    enum Field
    {
        Minute,
        Day,
        Month,
        Year,
    }

    string FormatTick(double time, Field field) => Local(time).ToString(
        field switch { Field.Minute => "t", Field.Day => Short(Culture.DateTimeFormat.MonthDayPattern), Field.Month => "MMM", _ => "yyyy" }, Culture);

    static readonly double[] fixedSteps =
    [
        .. ((double[])[1, 2, 5, 10, 15, 30]).Select(count => count * 60_000),
        .. ((double[])[1, 2, 3, 4, 6, 12]).Select(count => count * 3_600_000),
        .. ((double[])[1, 2, 7, 14]).Select(count => count * Day),
    ];

    static readonly int[] monthSteps = [1, 2, 3, 6, 12, 24, 60, 120, 240, 600, 1200];

    /// <summary>Sets of round places with their texts, from the shortest step to the longest.</summary>
    public IEnumerable<List<(double X, string Text)>> Ticks(double limit) => XType == CfLineChartXType.Time ? TimeTicks(limit) : NumberTicks(limit);

    IEnumerable<List<(double X, string Text)>> NumberTicks(double limit)
    {
        var range = MaxX - MinX;
        if (range == 0)
        {
            yield return [(MinX, FormatPosition(MinX))];
            yield break;
        }
        // A tick between two points, such as week 1.5, would have no meaning.
        var least = double.IsNaN(Step) && Positions.Length > 2 ? Positions.Skip(1).Zip(Positions, (next, before) => next - before).Min() : 0;
        for (var step = NiceStep(Math.Max(range / limit, least)); step <= range; step = NiceStep(step * 1.01))
        {
            yield return Multiples(MinX, MaxX, step).ConvertAll(value => (value, FormatPosition(value)));
        }
    }

    /// <summary>Round times follow the clock of the time zone, also when it changes to summer time.</summary>
    IEnumerable<List<(double X, string Text)>> TimeTicks(double limit)
    {
        var range = MaxX - MinX;
        var (start, end) = (MinX + Offset(MinX), MaxX + Offset(MaxX));
        foreach (var step in fixedSteps)
        {
            if (range / step > limit) continue;
            // Weeks start on Monday. The Unix time starts on Thursday.
            var origin = step % (7 * Day) == 0 ? 4 * Day : 0;
            List<double> times = [];
            for (var time = Math.Ceiling((start - origin) / step) * step + origin; time <= end; time += step) times.Add(time);
            yield return Collect(times, time => step >= Day || range > Day && time % Day == 0 ? Field.Day : Field.Minute);
        }
        foreach (var step in monthSteps)
        {
            if (range / (30 * Day * step) > limit) continue;
            var first = DateTime.UnixEpoch.AddMilliseconds(start);
            List<double> times = [];
            for (var month = (first.Year * 12 + first.Month - 1) / step * step; month / 12 < 9999; month += step)
            {
                if (month < 12) continue;
                var time = (new DateTime(month / 12, month % 12 + 1, 1) - DateTime.UnixEpoch).TotalMilliseconds;
                if (time > end) break;
                times.Add(time);
            }
            yield return Collect(times, time => DateTime.UnixEpoch.AddMilliseconds(time).Month == 1 ? Field.Year : Field.Month);
        }

        List<(double, string)> Collect(List<double> locals, Func<double, Field> field) => locals
            .Select(local => (Time: local - Offset(local - Offset(local)), Field: field(local)))
            .Where(tick => tick.Time >= MinX && tick.Time <= MaxX)
            .DistinctBy(tick => tick.Time)
            .Select(tick => (tick.Time, FormatTick(tick.Time, tick.Field))).ToList();
    }

    /// <summary>Removes the errors of binary rounding.</summary>
    public static double Clean(double value) => double.Parse(value.ToString("G12", CultureInfo.InvariantCulture), CultureInfo.InvariantCulture);

    /// <summary>The smallest of 1, 2, 2.5, 5, 10, and so on that is not less than the value.</summary>
    public static double NiceStep(double value)
    {
        var power = Math.Pow(10, Math.Floor(Math.Log10(value)));
        var factor = ((double[])[1, 2, 2.5, 5]).FirstOrDefault(candidate => candidate * power >= value * (1 - 1e-9), 10);
        return Clean(factor * power);
    }

    static List<double> Multiples(double start, double end, double step)
    {
        var first = Math.Ceiling(start / step - 1e-9);
        var last = Math.Floor(end / step + 1e-9);
        return Enumerable.Range(0, Math.Max(0, (int)(last - first) + 1)).Select(index => Clean((first + index) * step)).ToList();
    }
}

/// <summary>The places of all parts of a CfLineChart in pixels. The font size and the widths of the texts come from the control.</summary>
sealed class CfChartLayout
{
    /// <summary>A text of the horizontal axis. Left is the start of the text.</summary>
    public sealed record Tick(double Left, string Text);

    /// <summary>A line or a band, and the start of its text.</summary>
    public sealed record Reference(Rect Area, bool IsBand, CfLineChartAxis Axis, string Text, Point TextPlace);

    /// <summary>The name of a line.</summary>
    public sealed record Name(Point Place, string Text, bool IsMuted);

    readonly CfChartModel model;
    readonly double plotWidth;
    readonly double plotHeight;

    public CfChartLayout(
        CfChartModel model, double width, double plotHeight, double minAxisWidth, double gap, double font, bool showNames, Func<string, double> measure)
    {
        (this.model, this.plotHeight) = (model, plotHeight);
        Row = 1.5 * font;
        (Min, Max, var ticks) = model.Scale((int)(plotHeight / font / 3));
        var labels = ticks.ConvertAll(value => (Value: value, Text: model.FormatValue(value)));
        Left = Math.Max(minAxisWidth, labels.Select(label => measure(label.Text)).DefaultIfEmpty().Max() + gap);
        plotWidth = Math.Max(1, width - Left);
        var isEmpty = model.Positions.Length == 0;

        // The texts of the references on the horizontal axis need rows over the plot.
        List<double> rowEnds = [];
        Dictionary<CfLineChartReference, Point> places = [];
        foreach (var reference in model.References)
        {
            if (isEmpty || reference.Axis == CfLineChartAxis.Y || !IsVisible(reference, model.MinX, model.MaxX)) continue;
            var size = measure(reference.Label);
            var at = X(Math.Max(model.MinX, Start(reference)));
            var left = at + size > width ? Math.Max(0, at - size) : at;
            var row = rowEnds.FindIndex(end => end <= left);
            if (row < 0)
            {
                row = rowEnds.Count;
                rowEnds.Add(0);
            }
            rowEnds[row] = left + size + font;
            places[reference] = new(left, row * Row);
        }
        Top = rowEnds.Count * Row + font * 0.75;
        TicksTop = Bottom + font * 0.75;
        Height = TicksTop + Row;
        YTicks = labels.ConvertAll(label => (Y(label.Value), label.Text));
        if (isEmpty) return;

        foreach (var reference in model.References)
        {
            var (start, end) = (Start(reference), End(reference));
            if (reference.Axis == CfLineChartAxis.X)
            {
                if (!places.TryGetValue(reference, out var place)) continue;
                var (from, to) = (X(Math.Max(start, model.MinX)), X(Math.Min(end, model.MaxX)));
                References.Add(new(new(from, Top, to - from, plotHeight), reference.To is not null, reference.Axis, reference.Label, place));
            }
            else if (IsVisible(reference, Min, Max))
            {
                var (from, to) = (Y(Math.Min(end, Max)), Y(Math.Max(start, Min)));
                var top = from - Top < plotHeight / 10 ? from : from - Row;
                References.Add(new(
                    new(Left, from, plotWidth, to - from), reference.To is not null, reference.Axis, reference.Label,
                    new(Math.Max(Left, width - measure(reference.Label)), top)));
            }
        }

        // The widest set of round places whose texts have space.
        var distance = (plotWidth < 40 * font ? 4 : 5) * font;
        foreach (var candidate in model.Ticks(plotWidth / distance + 1))
        {
            if (candidate.Count == 0) break;
            var (previousEnd, previousCenter, fits) = (double.NegativeInfinity, double.NegativeInfinity, true);
            XTicks = [];
            foreach (var (x, text) in candidate)
            {
                var (center, size) = (X(x), measure(text));
                var left = center - size / 2 < Left - 1.5 * font ? center : center + size / 2 > width ? center - size : center - size / 2;
                fits &= left >= previousEnd + font && center >= previousCenter + distance;
                (previousEnd, previousCenter) = (left + size, center);
                XTicks.Add(new(left, text));
            }
            if (fits) break;
            XTicks = XTicks[..1];
        }
        if (showNames) AddNames(width, font, measure);
    }

    public double Row { get; }
    public double Left { get; }
    public double Top { get; }
    public double Bottom => Top + plotHeight;
    public double TicksTop { get; }
    public double Height { get; }
    public double Min { get; }
    public double Max { get; }
    public double Baseline => Y(Math.Clamp(0, Min, Max));
    public List<(double Y, string Text)> YTicks { get; }
    public List<Tick> XTicks { get; private set; } = [];
    public List<Reference> References { get; } = [];
    public List<Name> Names { get; } = [];

    public double X(double x) => Left + (model.MaxX > model.MinX ? (x - model.MinX) / (model.MaxX - model.MinX) : 0.5) * plotWidth;

    public double Y(double y) => Top + (Max - y) / (Max - Min) * plotHeight;

    /// <summary>The value is in the plot.</summary>
    public bool Contains(double y) => y >= Min - 1e-9 * (Max - Min) && y <= Max + 1e-9 * (Max - Min);

    /// <summary>The parts of a line between its gaps.</summary>
    public List<List<Point>> Runs(CfLineChartSeries series)
    {
        List<List<Point>> runs = [];
        var open = false;
        foreach (var point in series.Points)
        {
            if (!CfChartModel.HasValue(point))
            {
                open = false;
                continue;
            }
            if (!open) runs.Add([]);
            open = true;
            runs[^1].Add(new(X(point.X), Y(point.Y!.Value)));
        }
        return runs;
    }

    static double Start(CfLineChartReference reference) => Math.Min(reference.From, reference.To ?? reference.From);

    static double End(CfLineChartReference reference) => Math.Max(reference.From, reference.To ?? reference.From);

    static bool IsVisible(CfLineChartReference reference, double min, double max) => Start(reference) <= max && End(reference) >= min;

    /// <summary>The name is at the highest point of the line, but not at the edge. Without space, there is no name.</summary>
    void AddNames(double width, double font, Func<string, double> measure)
    {
        List<Rect> boxes = [];
        foreach (var line in model.Lines.OrderBy(line => line.Slot is null))
        {
            var half = measure(line.Series.Label) / 2;
            Point? best = null;
            foreach (var point in line.Series.Points)
            {
                if (!CfChartModel.HasValue(point) || !Contains(point.Y!.Value)) continue;
                var place = new Point(X(point.X), Y(point.Y.Value));
                if (place.X - half - font / 2 >= Left && place.X + half + font / 2 <= width && !(place.Y >= best?.Y)) best = place;
            }
            if (best is not { } at) continue;
            var top = at.Y - Top < 1.5 * font ? at.Y + 0.15 * font : at.Y - Row - 0.15 * font;
            var box = new Rect(at.X - half - font / 2, top, 2 * half + font, Row);
            if (boxes.Any(other => other.Left < box.Right && box.Left < other.Right && Math.Abs(other.Top - box.Top) < 1.4 * font)) continue;
            boxes.Add(box);
            Names.Add(new(new(at.X - half, top), line.Series.Label, line.Slot is null));
        }
    }
}
