namespace Cofob.Admin.UI;

/// <summary>A service in the table.</summary>
public sealed partial class ServiceRow(string id) : Row(id)
{
    Service? service;
    IReadOnlyList<Hour>? hours;

    public string Description { get; private set; } = "";

    /// <summary>The text of the search, which has a mark.</summary>
    public string Query { get; private set; } = "";

    public Status Status { get; private set; } = new("", default);

    public string Type => $"{service?.Type}";

    public string Region => $"{service?.Region}";

    public string Requests { get; private set; } = "";

    public string Latency => Format.Milliseconds(service?.Latency ?? 0);

    public IReadOnlyList<double> Traffic { get; private set; } = Array.Empty<double>();

    public string TrafficLabel => $"Requests of {Id} in the last 24 hours";

    public DateTimeOffset? DeployedAt => service is { Version: > 0 } ? Format.Ago(service.DeployedAt) : null;

    /// <summary>The text of a service without a deployment.</summary>
    public string Never => service is { Version: 0 } ? "never" : "";

    public string ActionsLabel => $"Actions for {Id}";

    public string Language => Format.Culture.Name;

    internal Service Service => service!;

    internal void Show(Service next, Status status, string query)
    {
        if (service == next && Status == status && Query == query) return;
        (service, Status, Query, Description) = (next, status, query, next.Description);
        if (hours != next.Hours)
        {
            hours = next.Hours;
            Requests = Format.Number(next.RequestsPerDay());
            Traffic = next.LastDay().Select(hour => (double)hour.Requests).ToArray();
        }
        Changed();
    }
}
