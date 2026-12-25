using System.Globalization;
using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class LineChartPage : GalleryPage
{
    static readonly DateTimeOffset midnight = new(2026, 12, 3, 0, 0, 0, TimeSpan.Zero);

    public LineChartPage()
    {
        InitializeComponent();
        Weather.Culture = new CultureInfo("en-GB");
        Weather.TimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Berlin");
        Weather.FormatX = time =>
            TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds((long)time), Weather.TimeZone).ToString("HH:mm", CultureInfo.InvariantCulture);
        Weather.FormatY = value => $"{CfFormat.Number(value)}°C";
    }

    /// <summary>Values at the same distance from each other.</summary>
    static CfLineChartPoint[] Points(double start, double step, params double?[] values) =>
        values.Select((value, index) => new CfLineChartPoint(start + index * step, value)).ToArray();

    /// <summary>Values from an hour of 3 December.</summary>
    static CfLineChartPoint[] Hours(int start, int step, params double?[] values) =>
        values.Select((value, index) => new CfLineChartPoint(midnight.AddHours(start + index * step), value)).ToArray();

    public TimeZoneInfo Utc => TimeZoneInfo.Utc;

    public Func<double, string> Milliseconds { get; } = value => $"{CfFormat.Number(value)} ms";

    public Func<double, string> Centimeters { get; } = value => $"{CfFormat.Number(value)} cm";

    public Func<double, string> Degrees { get; } = value => $"{CfFormat.Number(value)}°";

    public Func<double, string> Percent { get; } = value => $"{CfFormat.Number(value * 100, "0.#")}%";

    public Func<double, string> Grams { get; } = value => $"{CfFormat.Number(value, "0")} gf";

    public Func<double, string> Millimeters { get; } = value => $"{CfFormat.Number(value, "0.0")} mm";

    public IReadOnlyList<CfLineChartSeries> Kettle { get; } = new CfLineChartSeries[]
    {
        new("Kettle", Points(0, 5, 19, 31, 45, 58, 69, 79, 88, 95, 99)),
    };

    public IReadOnlyList<CfLineChartSeries> Berlin { get; } = new CfLineChartSeries[]
    {
        new("Berlin", Hours(0, 2, -2, -3, -3, -4, -2, 1, 4, 5, 3, 1, 0, -1)),
    };

    public IReadOnlyList<CfLineChartSeries> Visits { get; } = new CfLineChartSeries[]
    {
        new("Search", Points(1, 1, 420, 460, 455, 510, 560, 540, 610, 650)),
        new("Links", Points(1, 1, 310, 300, 340, 330, 350, 390, 380, 400)),
        new("Feed", Points(1, 1, 120, 150, 140, 180, 170, 210, 220, 260)),
        new("Newsletter", Points(1, 1, 60, 40, 220, 70, 50, 240, 60, 45)),
    };

    public IReadOnlyList<CfLineChartSeries> Errors { get; } = new CfLineChartSeries[]
    {
        new("Failed requests", Hours(0, 2, 2, 1, 0, 0, 3, 8, 21, 34, 12, 5, 3, 2), CfTone.Danger, HasArea: true),
    };

    public IReadOnlyList<CfLineChartSeries> Api { get; } = new CfLineChartSeries[]
    {
        new("API", Hours(0, 2, 182, 175, 170, 178, 240, 310, 420, 365, 290, 230, 205, 190)),
    };

    public IReadOnlyList<CfLineChartReference> Events { get; } = new CfLineChartReference[]
    {
        new("Deployment", midnight.AddHours(9.5)),
        new("Maintenance", midnight.AddHours(14), midnight.AddHours(17)),
        new("Limit 400 ms", 400, Axis: CfLineChartAxis.Y),
    };

    public IReadOnlyList<CfLineChartSeries> Planets { get; } = new CfLineChartSeries[]
    {
        new("Jupiter", Hours(16, 1, -12, 3, 18, 31, 42, 51, 56, 58, 56, 51, 42, 31, 18)),
        new("Saturn", Hours(16, 1, 28, 31, 32, 31, 28, 23, 16, 8, -1, -10, -18, -27, -34), IsMuted: true),
        new("Mars", Hours(16, 1, -44, -34, -23, -11, 1, 13, 24, 33, 40, 45, 46, 45, 40), IsMuted: true),
    };

    public IReadOnlyList<CfLineChartReference> Dark { get; } = new CfLineChartReference[]
    {
        new("Dark", midnight.AddHours(18), midnight.AddHours(28.5)),
    };

    public IReadOnlyList<CfLineChartSeries> Level { get; } = new CfLineChartSeries[]
    {
        new("Bridge", Hours(0, 2, 62, 64, 63, null, null, null, 58, 57, 55, null, 52, 51)),
    };

    public IReadOnlyList<CfLineChartSeries> RequestsByHour { get; } = new CfLineChartSeries[]
    {
        new("Requests", Enumerable.Range(0, 48).Select(hour =>
            new CfLineChartPoint(midnight.AddHours(hour - 24), Math.Round(800 + 1400 * (1 - Math.Cos(hour * Math.PI / 12)) + 90 * (hour % 5)))).ToArray(), HasArea: true),
    };

    public IReadOnlyList<CfLineChartSeries> ErrorsByHour { get; } = new CfLineChartSeries[]
    {
        new("Error rate", Enumerable.Range(0, 48).Select(hour =>
            new CfLineChartPoint(midnight.AddHours(hour - 24), (hour == 34 ? 9 : 1 + hour % 4) / 1000d)).ToArray(), CfTone.Danger),
    };

    /// <summary>The force goes up fast at the end of the travel.</summary>
    static CfLineChartPoint[] Switch(double peak, double end) => Enumerable.Range(0, 81).Select(index =>
    {
        var x = index / 20d;
        return new CfLineChartPoint(x, 30 + 15 * x + peak * Math.Exp(-4 * Math.Pow(x - 1.4, 2)) + (x > end ? (x - end) * 300 : 0));
    }).ToArray();

    public IReadOnlyList<CfLineChartSeries> Switches { get; } = new CfLineChartSeries[]
    {
        new("Brown", Switch(20, 3.8)),
        new("Red", Switch(0, 3.7), IsMuted: true),
        new("Blue", Switch(32, 3.9), IsMuted: true),
    };

    public IReadOnlyList<CfLineChartReference> Registers { get; } = new CfLineChartReference[] { new("Registers at 1.9 mm", 1.9) };
}
