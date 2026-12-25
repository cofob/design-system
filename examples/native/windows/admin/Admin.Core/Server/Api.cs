namespace Cofob.Admin;

/// <summary>
/// The requests to the server. This class simulates the network. For a real server, replace <see cref="Send{T}"/> with calls to
/// your API.
/// </summary>
public sealed class Api(IClock clock, Server server)
{
    /// <summary>The time of each request.</summary>
    public TimeSpan Delay { get; set; } = TimeSpan.FromMilliseconds(400);

    /// <summary>All requests fail.</summary>
    public bool IsFailing { get; set; }

    public async Task<T> Send<T>(Func<Server, T> request)
    {
        await Wait(Delay);
        return IsFailing ? throw new ApiError("The server returned 503.") : request(server);
    }

    public Task Send(Action<Server> request) => Send(server =>
    {
        request(server);
        return true;
    });

    /// <summary>Uploads a file in parts and reports the percentage.</summary>
    public async Task<Backup> UploadBackup(string serviceId, long size, Action<int> report)
    {
        for (var progress = 0; progress < 100; progress += 10)
        {
            await Wait(TimeSpan.FromMilliseconds(120));
            if (IsFailing && progress >= 40) throw new ApiError("The connection was lost at 40%.");
            report(progress);
        }
        return await Send(server => server.CreateBackup(serviceId, BackupKind.Imported, size));
    }

    public Task Wait(TimeSpan time)
    {
        var done = new TaskCompletionSource();
        clock.After(time, done.SetResult);
        return done.Task;
    }
}
