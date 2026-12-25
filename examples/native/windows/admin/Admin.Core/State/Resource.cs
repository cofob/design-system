namespace Cofob.Admin;

/// <summary>The state of a request, without the type of its data.</summary>
public interface IResource
{
    bool HasData { get; }

    /// <summary>The text of the last error, or null.</summary>
    string? Error { get; }

    /// <summary>Loads the data if nobody did it before.</summary>
    void LoadOnce();

    Task Load();
}

/// <summary>Data from the server. After a failed request, it keeps the old data.</summary>
/// <param name="request">Loads the data.</param>
/// <param name="notify">Runs after each change.</param>
public class Resource<T>(Func<Task<T>> request, Action notify) : IResource where T : class
{
    int changes;

    public T? Data { get; private set; }

    public bool HasData => Data is not null;

    public bool IsLoading { get; private set; }

    public string? Error { get; private set; }

    public void LoadOnce()
    {
        if (Data is null && !IsLoading && Error is null) _ = Load();
    }

    public async Task Load()
    {
        IsLoading = true;
        notify();
        while (true)
        {
            var before = changes;
            try
            {
                var data = await request();
                // The data is older than a change of the person.
                if (changes != before) continue;
                (Data, Error) = (data, null);
            }
            catch (ApiError error)
            {
                Error = error.Message;
            }
            break;
        }
        IsLoading = false;
        notify();
    }

    /// <summary>Shows a value at once and sends it. After an error, the old value returns and the task throws.</summary>
    public async Task Change(T data, Func<Task> send)
    {
        var before = Data;
        Set(data);
        try
        {
            await send();
            CountChange();
        }
        catch (ApiError) when (before is not null)
        {
            Set(before);
            throw;
        }
    }

    protected void Set(T data)
    {
        CountChange();
        Data = data;
        notify();
    }

    /// <summary>A request that started before a change has old data.</summary>
    protected void CountChange() => changes++;
}

/// <summary>A list from the server. Changes show at once, and go back if the server does not accept them.</summary>
public sealed class Collection<T>(Func<Task<IReadOnlyList<T>>> request, Action notify, IMessages messages)
    : Resource<IReadOnlyList<T>>(request, notify) where T : class, IItem
{
    public IReadOnlyList<T> Items => Data ?? [];

    public T? Find(string id) => Items.FirstOrDefault(item => item.Id == id);

    /// <summary>Adds items, or replaces the items with the same ID.</summary>
    public void Put(IReadOnlyList<T> items) => Set([.. Items.Where(own => !items.Any(item => item.Id == own.Id)), .. items]);

    public void Remove(IReadOnlyList<string> ids) => Set([.. Items.Where(item => !ids.Contains(item.Id))]);

    /// <summary>Changes items and sends the change. After an error, only these items go back, and a message shows. The result is false then.</summary>
    public Task<bool> Change(IReadOnlyList<string> ids, Func<T, T> update, Func<Task> send, string failure) =>
        Change(ids, () => Set([.. Items.Select(item => ids.Contains(item.Id) ? update(item) : item)]), send, failure);

    /// <summary>Removes items and shows a message with an undo button for ten seconds.</summary>
    public async Task RemoveWithUndo(IReadOnlyList<string> ids, Message done, string failure, Func<Task> send, Func<IReadOnlyList<T>, Task> restore)
    {
        T[] removed = [.. Items.Where(item => ids.Contains(item.Id))];
        if (!await Change(ids, () => Remove(ids), send, failure)) return;
        messages.Show(done with { ActionLabel = "Undo", Action = () => _ = Undo(), Duration = TimeSpan.FromSeconds(10) });

        async Task Undo()
        {
            Put(removed);
            try
            {
                await restore(removed);
                CountChange();
            }
            catch (ApiError error)
            {
                Remove(ids);
                messages.Show(new("Undo failed", error.Message, MessageTone.Danger));
            }
        }
    }

    async Task<bool> Change(IReadOnlyList<string> ids, Action change, Func<Task> send, string failure)
    {
        T[] before = [.. Items.Where(item => ids.Contains(item.Id))];
        change();
        try
        {
            await send();
            CountChange();
            return true;
        }
        catch (ApiError error)
        {
            Put(before);
            messages.Show(new(failure, error.Message, MessageTone.Danger));
            return false;
        }
    }
}
