namespace Cofob.Admin;

/// <summary>The place in the app: a page, and its filters and open dialog. An example is /services?status=Failed&amp;page=2.</summary>
public sealed record Location(string Path, IReadOnlyDictionary<string, string> Query)
{
    /// <summary>Parts of the path, such as services, auth, and logs.</summary>
    public IReadOnlyList<string> Segments { get; } = [.. Path.Split('/', StringSplitOptions.RemoveEmptyEntries).Select(Uri.UnescapeDataString)];

    /// <summary>A value after the question mark, or empty text.</summary>
    public string this[string name] => Query.GetValueOrDefault(name) ?? "";

    public string? Segment(int index) => index < Segments.Count ? Segments[index] : null;

    public static Location Parse(string address)
    {
        var parts = address.Split('?', 2);
        var values = parts.ElementAtOrDefault(1)?.Split('&', StringSplitOptions.RemoveEmptyEntries) ?? [];
        var query = new Dictionary<string, string>();
        foreach (var value in values)
        {
            var pair = value.Split('=', 2);
            query[Uri.UnescapeDataString(pair[0])] = Uri.UnescapeDataString(pair.ElementAtOrDefault(1) ?? "");
        }
        return new(parts[0], query);
    }

    /// <summary>The same page with other values. Empty text removes a value.</summary>
    public Location With(params (string Name, string Value)[] changes)
    {
        var query = new Dictionary<string, string>(Query);
        foreach (var (name, value) in changes)
        {
            if (value.Length > 0) query[name] = value;
            else query.Remove(name);
        }
        return new(Path, query);
    }

    public override string ToString() =>
        Query.Count == 0 ? Path : $"{Path}?{string.Join('&', Query.Select(value => $"{Uri.EscapeDataString(value.Key)}={Uri.EscapeDataString(value.Value)}"))}";
}

/// <summary>The current place and the history.</summary>
public sealed class Navigator
{
    readonly Stack<Location> back = [], forward = [];
    bool isAsking;

    public Location Location { get; private set; } = Location.Parse("/");

    public bool CanGoBack => back.Count > 0;

    public bool CanGoForward => forward.Count > 0;

    /// <summary>Decides if the person can leave the page, for example with changes that are not saved. The next page has no guard.</summary>
    public Func<Task<bool>>? Guard { get; set; }

    public event Action? Changed;

    public async void Go(string address)
    {
        var next = Location.Parse(address);
        if (next.ToString() == Location.ToString()) return;
        if (!await CanLeave(next)) return;
        back.Push(Location);
        forward.Clear();
        Show(next);
    }

    public async void GoBack() => await Move(back, forward);

    public async void GoForward() => await Move(forward, back);

    async Task Move(Stack<Location> from, Stack<Location> to)
    {
        if (from.Count == 0 || !await CanLeave(from.Peek())) return;
        to.Push(Location);
        Show(from.Pop());
    }

    /// <summary>Changes the filters or the open dialog of the page, without a new entry in the history. Empty text removes a value.</summary>
    public void SetQuery(params (string Name, string Value)[] changes)
    {
        var next = Location.With(changes);
        if (next.ToString() != Location.ToString()) Show(next);
    }

    /// <summary>Asks the guard. The window does it too before it closes.</summary>
    public async Task<bool> CanLeave(Location? next = null)
    {
        if (Guard is not { } guard || next?.Path == Location.Path) return true;
        // The question is open already.
        if (isAsking) return false;
        isAsking = true;
        try
        {
            if (!await guard()) return false;
            Guard = null;
            return true;
        }
        finally
        {
            isAsking = false;
        }
    }

    void Show(Location next)
    {
        Location = next;
        Changed?.Invoke();
    }
}
