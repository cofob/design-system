using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>A line of the table.</summary>
public sealed record HourText(string Time, string Requests, string Errors, string ErrorRate);

/// <summary>Requests and error rate of each hour, as two charts with one cursor or as a table.</summary>
sealed partial class TrafficView : UserControl
{
    IReadOnlyList<Hour> hours;

    public TrafficView(IReadOnlyList<Hour> hours)
    {
        this.hours = hours;
        InitializeComponent();
        foreach (var chart in (CfLineChart[])[Requests, ErrorRate]) (chart.Culture, chart.TimeZone) = (Format.Culture, Format.Zone);
        Requests.FormatY = Format.Number;
        ErrorRate.FormatY = Format.Percent;
        Show(hours);
    }

    public void Show(IReadOnlyList<Hour> next)
    {
        hours = next;
        ShowHours(null, EventArgs.Empty);
    }

    void ShowHours(object? sender, EventArgs args)
    {
        // The first values of the controls come before the elements after them.
        if (Hours is null) return;
        Hour[] visible = [.. hours.TakeLast(int.Parse(Range.SelectedValue ?? "24", CultureInfo.InvariantCulture))];
        var total = Traffic.Sum(visible);
        Sum.Text = $"{Format.Number(total.Requests)} requests, {Format.Percent(total.ErrorRate)} errors";
        var isTable = Kind.SelectedValue == "Table";
        Charts.Visibility = isTable ? Visibility.Collapsed : Visibility.Visible;
        Hours.Visibility = isTable ? Visibility.Visible : Visibility.Collapsed;
        if (isTable)
        {
            Hours.ItemsSource = visible.Reverse()
                .Select(hour => new HourText(Format.DayAndTime(hour.Time), Format.Number(hour.Requests), Format.Number(hour.Errors), Format.Percent(Traffic.ErrorRate(hour))))
                .ToArray();
            return;
        }
        Requests.Series = Line("Requests", hour => hour.Requests, hasArea: true);
        ErrorRate.Series = Line("Error rate", Traffic.ErrorRate, CfTone.Danger);
        // Without this, a chart of very few errors looks like a chart of many.
        ErrorRate.Maximum = visible.All(hour => Traffic.ErrorRate(hour) < 0.01) ? 0.01 : double.NaN;

        CfLineChartSeries[] Line(string label, Func<Hour, double> value, CfTone tone = CfTone.Default, bool hasArea = false) =>
            [new(label, visible.Select(hour => new CfLineChartPoint(hour.Time, value(hour))).ToArray(), tone, hasArea)];
    }

    void MoveCursor(object? sender, EventArgs args)
    {
        var (from, to) = ReferenceEquals(sender, Requests) ? (Requests, ErrorRate) : (ErrorRate, Requests);
        to.Cursor = from.Cursor;
    }
}
