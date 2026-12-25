namespace Cofob.Admin;

/// <summary>The filters, the order, and the page of the services, which are in the address.</summary>
public static class ServiceFilter
{
    public const int PageSize = 12;

    static readonly Dictionary<string, Func<Service, IComparable>> values = new()
    {
        ["Name"] = service => service.Id,
        ["Status"] = service => $"{service.Status}",
        ["Type"] = service => $"{service.Type}",
        ["Region"] = service => $"{service.Region}",
        ["Requests"] = service => service.RequestsPerDay(),
        ["Latency"] = service => service.Latency,
        ["Deployed"] = service => service.DeployedAt,
    };

    /// <summary>The order in the address: sort=Name goes up, and sort=-Name goes down.</summary>
    public static (string Column, bool IsDescending) ReadSort(Location location)
    {
        var sort = location["sort"];
        var column = sort.TrimStart('-');
        return values.ContainsKey(column) ? (column, sort.StartsWith('-')) : ("Name", false);
    }

    public static string WriteSort(string column, bool isDescending) => isDescending ? $"-{column}" : column == "Name" ? "" : column;

    public static IReadOnlyList<Service> Select(IReadOnlyList<Service> services, Location location)
    {
        var text = location["q"].Trim();
        var (column, isDescending) = ReadSort(location);
        var found = services.Where(service =>
            Matches("status", service.Status) && Matches("type", service.Type) && Matches("region", service.Region)
            && $"{service.Id} {service.Description}".Contains(text, StringComparison.OrdinalIgnoreCase));
        return [.. (isDescending ? found.OrderByDescending(values[column]) : found.OrderBy(values[column])).ThenBy(service => service.Id, StringComparer.Ordinal)];

        bool Matches(string name, Enum value) => location[name] is var wanted && (wanted.Length == 0 || wanted == $"{value}");
    }
}

/// <summary>One page of a list.</summary>
public sealed record PageOf<T>(IReadOnlyList<T> Items, int Page, int Count)
{
    /// <summary>The number in the address can be too large after a filter.</summary>
    public static PageOf<T> Create(IReadOnlyList<T> all, string page, int size)
    {
        var count = Math.Max(1, (all.Count + size - 1) / size);
        var number = Math.Clamp(int.TryParse(page, out var value) ? value : 1, 1, count);
        return new([.. all.Skip((number - 1) * size).Take(size)], number, count);
    }
}
