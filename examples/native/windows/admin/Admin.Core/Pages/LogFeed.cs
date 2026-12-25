namespace Cofob.Admin;

/// <summary>The log of a service. It asks only for the new lines and keeps the last 600.</summary>
public sealed class LogFeed(Api api, IClock clock, string serviceId) : IDisposable
{
    const int most = 600;

    static readonly TimeSpan interval = TimeSpan.FromMilliseconds(1200);

    IDisposable? timer;
    bool isClosed, isLoading;

    /// <summary>The lines, or null before the first answer.</summary>
    public IReadOnlyList<LogLine>? Lines { get; private set; }

    public string? Error { get; private set; }

    public bool IsPaused
    {
        get;
        set
        {
            field = value;
            if (!value) Load();
            Changed?.Invoke();
        }
    }

    public event Action? Changed;

    public async void Load()
    {
        if (isLoading || isClosed) return;
        isLoading = true;
        timer?.Dispose();
        IReadOnlyList<LogLine>? added = null;
        try
        {
            added = await api.Send(server => server.GetLog(serviceId, Lines is [.., var last] ? last.Id : null));
            Error = null;
        }
        catch (ApiError error)
        {
            Error = error.Message;
        }
        isLoading = false;
        // An answer that comes after the pause would move the text. The next request asks for the same lines.
        if (isClosed || IsPaused) return;
        if (added is not null) Lines = [.. (Lines ?? []).Concat(added).TakeLast(most)];
        timer = clock.After(interval, Load);
        Changed?.Invoke();
    }

    public static IEnumerable<LogLine> Filter(IEnumerable<LogLine> lines, IReadOnlyCollection<LogLevel> levels, string text) =>
        lines.Where(line => levels.Contains(line.Level) && line.Text.Contains(text, StringComparison.OrdinalIgnoreCase));

    /// <summary>The text of a file.</summary>
    public static string Write(IEnumerable<LogLine> lines) =>
        string.Concat(lines.Select(line => $"{line.Time.UtcDateTime:yyyy-MM-ddTHH:mm:ss.fffZ} {$"{line.Level}".ToLowerInvariant(),-5} {line.Text}\n"));

    public void Dispose()
    {
        isClosed = true;
        timer?.Dispose();
    }
}
