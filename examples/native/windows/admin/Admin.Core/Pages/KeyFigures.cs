namespace Cofob.Admin;

/// <summary>A number with the change from the time before, and its history.</summary>
/// <param name="Value">The number of the last period.</param>
/// <param name="Before">The number of the period before.</param>
/// <param name="History">Smaller periods, from the oldest to the newest.</param>
public sealed record Figure(double Value, double Before, IReadOnlyList<double> History)
{
    /// <summary>For example 0.05 for 5% more.</summary>
    public double Change => Value / (Before == 0 ? 1 : Before) - 1;
}

/// <summary>The four numbers at the start of the overview.</summary>
public sealed record KeyFigures(Figure Requests, Figure ErrorRate, Figure Availability, Figure Deployments)
{
    public static KeyFigures Create(IReadOnlyList<Service> services, IReadOnlyList<Deployment> deployments)
    {
        var hours = Traffic.SumHours(services);
        var today = Traffic.Sum(hours.TakeLast(24));
        var yesterday = Traffic.Sum(hours.SkipLast(24).TakeLast(24));
        Total[] blocks = [.. hours.TakeLast(72).Chunk(3).Select(Traffic.Sum)];
        var end = hours.Count == 0 ? default : hours[^1].Time.AddHours(1);
        double[] days =
        [
            .. Enumerable.Range(-13, 14).Select(day =>
                (double)deployments.Count(own => own.StartedAt > end.AddDays(day - 1) && own.StartedAt <= end.AddDays(day))),
        ];
        return new(
            new(today.Requests, yesterday.Requests, [.. blocks.Select(block => (double)block.Requests)]),
            new(today.ErrorRate, yesterday.ErrorRate, [.. blocks.Select(block => block.ErrorRate)]),
            new(Available(Downtime(60, 90)), Available(Downtime(30, 60)), [.. Enumerable.Range(0, 30).Select(index => -(double)Downtime(index * 3, index * 3 + 3))]),
            new(days[7..].Sum(), days[..7].Sum(), days));

        int Downtime(int from, int to) => services.Sum(service => service.Uptime.Take(from..to).Sum(day => day.DowntimeMinutes));

        double Available(int minutes) => 1 - minutes / (30 * 24 * 60.0 * Math.Max(1, services.Count));
    }
}
