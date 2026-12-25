namespace Cofob.Messenger.Tests;

/// <summary>A clock that runs the actions when a test moves it.</summary>
sealed class ManualClock : IClock
{
    readonly List<Entry> entries = [];

    public DateTimeOffset Now { get; private set; } = new(new DateTime(2026, 5, 14, 12, 0, 0, DateTimeKind.Local));

    public IDisposable After(TimeSpan delay, Action action)
    {
        var entry = new Entry(entries, Now + delay, action);
        entries.Add(entry);
        return entry;
    }

    public void Move(double seconds)
    {
        var end = Now.AddSeconds(seconds);
        while (entries.Where(entry => entry.Time <= end).MinBy(entry => entry.Time) is { } next)
        {
            Now = next.Time;
            entries.Remove(next);
            next.Action();
        }
        Now = end;
    }

    sealed record Entry(List<Entry> Entries, DateTimeOffset Time, Action Action) : IDisposable
    {
        public void Dispose() => Entries.RemoveAll(entry => ReferenceEquals(entry, this));
    }
}

/// <summary>The app without a window, with a folder of its own.</summary>
sealed class TestApp : IDisposable
{
    public TestApp()
    {
        Store = Start();
        Simulation = new(Store, Clock);
    }

    public string Folder { get; } = Directory.CreateTempSubdirectory("messenger").FullName;

    public ManualClock Clock { get; } = new();

    public bool IsOnline { get; set; } = true;

    public Store Store { get; }

    public Simulation Simulation { get; }

    /// <summary>Starts the app again with the saved state.</summary>
    public Store Start() => new(Clock, new Storage(Folder), () => IsOnline);

    public void Dispose() => Directory.Delete(Folder, true);
}
