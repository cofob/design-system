namespace Cofob.Admin.Tests;

/// <summary>A clock that runs the actions when a test moves it.</summary>
sealed class ManualClock : IClock
{
    readonly List<Entry> entries = [];

    public DateTimeOffset Now { get; private set; } = new(2026, 5, 14, 12, 0, 0, TimeSpan.Zero);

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

sealed class TestMessages : IMessages
{
    public List<Message> Shown { get; } = [];

    public Message Last => Shown[^1];

    public void Show(Message message) => Shown.Add(message);

    public async void Follow(Task task, Message pending, Message success, Message failure)
    {
        Shown.Add(pending);
        try
        {
            await task;
            Shown.Add(success);
        }
        catch (ApiError error)
        {
            Shown.Add(failure with { Description = error.Message });
        }
    }
}

/// <summary>The app without a window, with a folder of its own.</summary>
sealed class TestApp : IDisposable
{
    public TestApp()
    {
        Api = new(Clock, new Server(Clock));
        Store = Start();
        foreach (var load in (Action[])[Store.Services.LoadOnce, Store.Deployments.LoadOnce, Store.Members.LoadOnce, Store.Backups.LoadOnce, Store.Incidents.LoadOnce, Store.Notifications.LoadOnce, Store.Access.LoadOnce]) load();
        Clock.Move(1);
    }

    public string Folder { get; } = Directory.CreateTempSubdirectory("admin").FullName;

    public ManualClock Clock { get; } = new();

    public Api Api { get; }

    public Navigator Navigator { get; } = new();

    public TestMessages Messages { get; } = new();

    public Store Store { get; }

    /// <summary>Starts the app again with the saved settings.</summary>
    public Store Start() => new(Clock, Api, new(Folder), Navigator, Messages);

    /// <summary>Moves the clock until the task ends. The task can fail.</summary>
    public T Run<T>(Task<T> task)
    {
        Clock.Move(1);
        Assert.IsTrue(task.IsCompleted, "The task still runs.");
        return task.GetAwaiter().GetResult();
    }

    public void Run(Task task)
    {
        Clock.Move(1);
        Assert.IsTrue(task.IsCompleted, "The task still runs.");
        task.GetAwaiter().GetResult();
    }

    public void Dispose() => Directory.Delete(Folder, true);
}
