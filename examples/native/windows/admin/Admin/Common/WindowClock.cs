using Microsoft.UI.Dispatching;

namespace Cofob.Admin.UI;

/// <summary>The time of the computer, or another one for the tests. The actions run on the thread of the window.</summary>
sealed class WindowClock(DispatcherQueue queue, DateTimeOffset? start) : IClock
{
    /// <summary>The distance to the time of the computer.</summary>
    public TimeSpan Offset { get; } = start is { } time ? time - DateTimeOffset.Now : TimeSpan.Zero;

    /// <summary>A timer must stay in memory until its time.</summary>
    readonly HashSet<Entry> entries = [];

    public DateTimeOffset Now => DateTimeOffset.Now + Offset;

    public IDisposable After(TimeSpan delay, Action action)
    {
        var entry = new Entry(entries, queue.CreateTimer());
        entries.Add(entry);
        entry.Timer.Interval = delay;
        entry.Timer.IsRepeating = false;
        entry.Timer.Tick += (_, _) =>
        {
            // The timer can tick once more after Stop.
            if (entries.Remove(entry)) action();
        };
        entry.Timer.Start();
        return entry;
    }

    sealed class Entry(HashSet<Entry> entries, DispatcherQueueTimer timer) : IDisposable
    {
        public DispatcherQueueTimer Timer => timer;

        public void Dispose()
        {
            timer.Stop();
            entries.Remove(this);
        }
    }
}
