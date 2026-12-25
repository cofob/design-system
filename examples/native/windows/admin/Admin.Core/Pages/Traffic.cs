namespace Cofob.Admin;

/// <summary>Sums of requests and errors.</summary>
public readonly record struct Total(long Requests, long Errors)
{
    public double ErrorRate => Requests == 0 ? 0 : (double)Errors / Requests;
}

public static class Traffic
{
    /// <summary>Adds the hours of all services. All services have the same hours.</summary>
    public static IReadOnlyList<Hour> SumHours(IReadOnlyList<Service> services) => services.Count == 0 ? [] :
    [
        .. services[0].Hours.Select((hour, index) => new Hour(
            hour.Time, services.Sum(service => service.Hours[index].Requests), services.Sum(service => service.Hours[index].Errors))),
    ];

    public static Total Sum(IEnumerable<Hour> hours)
    {
        long requests = 0, errors = 0;
        foreach (var hour in hours)
        {
            requests += hour.Requests;
            errors += hour.Errors;
        }
        return new(requests, errors);
    }

    public static double ErrorRate(Hour hour) => new Total(hour.Requests, hour.Errors).ErrorRate;

    public static IReadOnlyList<Hour> LastDay(this Service service) => [.. service.Hours.TakeLast(24)];

    public static long RequestsPerDay(this Service service) => Sum(service.Hours.TakeLast(24)).Requests;
}
