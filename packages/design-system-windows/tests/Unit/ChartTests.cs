using System.Globalization;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class ChartTests
{
    static CfLineChartSeries Line(string label, params (double X, double? Y)[] points) => new(label, points.Select(point => new CfLineChartPoint(point.X, point.Y)).ToArray());

    static CfChartModel Model(params CfLineChartSeries[] series) => new CfChartModel { Series = series, Culture = CultureInfo.GetCultureInfo("en-US"), TimeZone = TimeZoneInfo.Utc }.Prepare();

    [TestMethod]
    [DataRow(0.3, 0.5)]
    [DataRow(1, 1)]
    [DataRow(1.01, 2)]
    [DataRow(21, 25)]
    [DataRow(3000, 5000)]
    public void Steps_are_round(double value, double step) => Assert.AreEqual(step, CfChartModel.NiceStep(value));

    [TestMethod]
    public void Scale_starts_at_zero_and_ends_at_a_round_value()
    {
        var (min, max, ticks) = Model(Line("Visits", (1, 12), (2, 87))).Scale(5);
        Assert.AreEqual((0d, 100d), (min, max));
        CollectionAssert.AreEqual((double[])[0, 20, 40, 60, 80, 100], ticks);
        Assert.IsTrue(Model(Line("Balance", (1, -30), (2, 10))).Scale(4).Min <= -30);
    }

    [TestMethod]
    public void Cursor_reads_between_points_and_not_in_a_gap()
    {
        var model = Model(Line("Visits", (1, 10), (2, 20), (3, null), (4, 40)));
        Assert.AreEqual("15", model.At(1.5).Values[0].Text);
        Assert.AreEqual("No data", model.At(3.5).Values[0].Text);
        Assert.IsFalse(model.At(double.NaN).IsActive);
        Assert.AreEqual(4, model.At(double.NaN).At);
        Assert.AreEqual(1, model.Nearest(2.4));
        Assert.AreEqual("2: Visits 20", model.At(2).Sentence);
    }

    [TestMethod]
    public void Muted_line_has_no_value_at_the_cursor()
    {
        var model = Model(Line("This year", (1, 1)), Line("Last year", (1, 2)) with { IsMuted = true });
        CollectionAssert.AreEqual((string[])["This year"], model.Read.Select(line => line.Series.Label).ToArray());
    }

    [TestMethod]
    public void Ticks_of_time_are_at_midnight()
    {
        var start = new DateTimeOffset(2026, 7, 1, 0, 0, 0, TimeSpan.Zero).ToUnixTimeMilliseconds();
        var model = new CfChartModel
        {
            Series = new[] { Line("Visits", [.. Enumerable.Range(0, 11).Select(day => ((double)(start + day * CfChartModel.Day), (double?)day))]) },
            XType = CfLineChartXType.Time,
            Culture = CultureInfo.GetCultureInfo("en-US"),
            TimeZone = TimeZoneInfo.Utc,
        }.Prepare();
        var ticks = model.Ticks(6).First();
        Assert.IsTrue(ticks.Count is > 2 and <= 7);
        Assert.IsTrue(ticks.All(tick => tick.X % CfChartModel.Day == 0));
        // Each second day since the start of the Unix time, as on the web, so the first day of the data has no tick.
        Assert.AreEqual("Jul 2, Jul 4, Jul 6, Jul 8, Jul 10", string.Join(", ", ticks.Select(tick => tick.Text)));
    }

    [TestMethod]
    public void Sparkline_has_a_part_for_each_side_of_a_gap()
    {
        var runs = CfSparkline.Runs((double[])[0, 5, double.NaN, 10], double.NaN, double.NaN, new(100, 32));
        CollectionAssert.AreEqual((int[])[2, 1], runs.Select(run => run.Count).ToArray());
        Assert.AreEqual(new Windows.Foundation.Point(0, 30), runs[0][0]);
        Assert.AreEqual(new Windows.Foundation.Point(100, 2), runs[1][0]);
    }

    [TestMethod]
    public void Uptime_counts_each_status() => Assert.AreEqual("Working: 2, Down: 1", CfUptimeBar.Summarize(
        (CfUptimePeriod[])[new("Monday", "Down", CfTone.Danger), new("Tuesday", "Working", CfTone.Success), new("Wednesday", "Working", CfTone.Success)]));

    [TestMethod]
    public Task Uptime_reads_the_period_of_the_keyboard() => Ui.Run(async app =>
    {
        var bar = await app.Show(new CfUptimeBar
        {
            Width = 300,
            Label = "Website",
            Periods = new CfUptimePeriod[] { new("Monday", "Down", CfTone.Danger, "2 hours"), new("Tuesday", "Working", CfTone.Success) },
        });
        var plot = bar.Part<CfPlot>("Plot");
        var peer = FrameworkElementAutomationPeer.CreatePeerForElement(plot);
        Assert.AreEqual("Tuesday: Working", ((IValueProvider)peer.GetPattern(PatternInterface.Value)).Value);
        ((IRangeValueProvider)peer.GetPattern(PatternInterface.RangeValue)).SetValue(0);
        Assert.AreEqual("Monday: Down, 2 hours", ((IValueProvider)peer.GetPattern(PatternInterface.Value)).Value);
    });

    [TestMethod]
    public Task Line_chart_calls_back_only_for_a_person() => Ui.Run(async app =>
    {
        var chart = await app.Show(new CfLineChart { Width = 500, Label = "Visits", Series = new[] { Line("Visits", (1, 10), (2, 20), (3, 30)) } });
        var changes = 0;
        chart.CursorChanged += (_, _) => changes++;
        chart.Cursor = 1;
        Assert.AreEqual(0, changes);
        chart.Part<CfPlot>("Plot").Select(1);
        Assert.AreEqual(1, changes);
        Assert.AreEqual(2, chart.Cursor);
        // New data does not break a chart, also when it is empty.
        chart.Series = Array.Empty<CfLineChartSeries>();
        await Ui.Settle();
    });

    /// <summary>This is what a two-way x:Bind does. Without a cursor, the value is NaN, which is not equal to itself.</summary>
    [TestMethod]
    public Task Two_line_charts_share_a_cursor() => Ui.Run(async app =>
    {
        CfLineChart Create() => new() { Width = 500, Label = "Visits", Series = new[] { Line("Visits", (1, 10), (2, 20), (3, 30)) } };
        var (first, second) = (Create(), Create());
        first.RegisterPropertyChangedCallback(CfLineChart.CursorProperty, (_, _) => second.Cursor = first.Cursor);
        second.RegisterPropertyChangedCallback(CfLineChart.CursorProperty, (_, _) => first.Cursor = second.Cursor);
        await app.Show(new StackPanel { Children = { first, second } });
        var plot = second.Part<CfPlot>("Plot");
        plot.Point(0.5, false);
        Assert.AreEqual(2, first.Cursor);
        plot.Leave(true);
        Assert.AreEqual(double.NaN, first.Cursor);
        Assert.AreEqual(double.NaN, second.Cursor);
    });
}
