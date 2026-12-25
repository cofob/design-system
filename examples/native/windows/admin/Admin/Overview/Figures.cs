using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The numbers of the overview.</summary>
static class Figures
{
    const int serviceLimit = 60, memberLimit = 15, busiestCount = 8;
    const long storageLimit = 200_000_000_000;

    /// <summary>Two grids, because three columns would leave one figure alone.</summary>
    public static CfGrid Cards(KeyFigures figures) => Pair(
        408,
        Pair(
            192,
            Card("Requests in 24 hours", Format.Compact(figures.Requests.Value), figures.Requests, "in a day", CfTrendDirection.Up),
            Card("Error rate in 24 hours", Format.Percent(figures.ErrorRate.Value), figures.ErrorRate, "in a day", CfTrendDirection.Down)),
        Pair(
            192,
            Card("Availability in 30 days", Format.Percent(figures.Availability.Value), figures.Availability, "in 30 days", CfTrendDirection.Up),
            Card("Deployments in 7 days", Format.Number(figures.Deployments.Value), figures.Deployments, "in 7 days", CfTrendDirection.Flat)));

    static CfGrid Pair(double width, UIElement first, UIElement second) => new() { Columns = 2, MinColumnWidth = width, Children = { first, second } };

    /// <param name="better">The good direction. Flat is for a number that is neither good nor bad.</param>
    static CfCard Card(string label, string value, Figure figure, string period, CfTrendDirection better)
    {
        var change = Math.Abs(figure.Change);
        var direction = change < 0.00005 ? CfTrendDirection.Flat : figure.Change > 0 ? CfTrendDirection.Up : CfTrendDirection.Down;
        var isNeutral = direction == CfTrendDirection.Flat || better == CfTrendDirection.Flat;
        return new()
        {
            Content = new StackPanel
            {
                Gap = CfGap.Md,
                Children =
                {
                    new CfStat
                    {
                        Label = label,
                        Value = value,
                        Description = period,
                        Trend = Format.Percent(change, change < 0.01 ? 2 : 0),
                        TrendDirection = direction,
                        TrendTone = isNeutral ? CfTone.Default : direction == better ? CfTone.Success : CfTone.Danger,
                    },
                    new CfSparkline { Values = figure.History, Label = $"{label}: history", Tone = CfTone.Accent, HasArea = true },
                },
            },
        };
    }

    /// <summary>The services with the most requests.</summary>
    public static CfTable Busiest(Session session, IReadOnlyList<Service> services)
    {
        var table = new CfTable
        {
            MinTableWidth = 576,
            VerticalContentAlignment = VerticalAlignment.Center,
            ItemsSource = services.OrderByDescending(service => service.RequestsPerDay()).Take(busiestCount).ToArray(),
        };
        AutomationProperties.SetName(table, "Busiest services");
        Add("Service", service => Parts.Link(session, service.Id, $"/services/{service.Id}"), isRowHeader: true);
        Add("Region", service => $"{service.Region}");
        Add("Requests", service => Format.Number(service.RequestsPerDay()), isNumeric: true);
        Add("Errors", service => Format.Percent(Traffic.Sum(service.LastDay()).ErrorRate), isNumeric: true);
        Add("Latency", service => Format.Milliseconds(service.Latency), isNumeric: true);
        Add("Traffic", Line);
        return table;

        void Add(string header, Func<Service, object> cell, bool isRowHeader = false, bool isNumeric = false) => table.Columns.Add(new()
        {
            Header = header,
            Cell = item => cell((Service)item),
            IsRowHeader = isRowHeader,
            IsNumeric = isNumeric,
        });
    }

    static CfSparkline Line(Service service) => new()
    {
        Values = service.LastDay().Select(hour => (double)hour.Requests).ToArray(),
        Label = $"Requests of {service.Id} in the last 24 hours",
    };

    public static StackPanel Quotas(int services, int memory, long storage, int members)
    {
        return new()
        {
            Gap = CfGap.Md,
            Children =
            {
                Quota("Services", services, serviceLimit, Format.Number),
                Quota("Memory", memory, Server.MemoryLimit, Format.Memory),
                Quota("Backups", storage, storageLimit, Format.Bytes),
                Quota("Members", members, memberLimit, Format.Number),
            },
        };

        static CfMeter Quota(string label, double value, double max, Func<double, string> text) => new()
        {
            Label = label,
            Maximum = max,
            Value = value,
            Low = max * 0.8,
            High = max * 0.95,
            Optimum = 0,
            ValueText = $"{text(value)} of {text(max)}",
        };
    }

    public static StackPanel Regions(IReadOnlyList<Service> services)
    {
        var all = services.Sum(service => service.RequestsPerDay());
        var list = new StackPanel { Gap = CfGap.Md };
        foreach (var region in Enum.GetValues<Region>())
        {
            var requests = services.Where(service => service.Region == region).Sum(service => service.RequestsPerDay());
            list.Children.Add(new CfMeter { Label = $"{region}", Maximum = Math.Max(1, all), Value = requests, ValueText = Format.Number(requests) });
        }
        return list;
    }
}
