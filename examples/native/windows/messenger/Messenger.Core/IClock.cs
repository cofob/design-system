namespace Cofob.Messenger;

/// <summary>The time, and actions that run later on the thread of the window. The tests have a clock that they move.</summary>
public interface IClock
{
    /// <summary>The local time.</summary>
    DateTimeOffset Now { get; }

    /// <summary>Runs the action after some time. Dispose cancels it.</summary>
    IDisposable After(TimeSpan delay, Action action);
}
