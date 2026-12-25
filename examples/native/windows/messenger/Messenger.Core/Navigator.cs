namespace Cofob.Messenger;

/// <summary>A place in the app: a chat, or the list of the chats, and a message to show.</summary>
public sealed record Route(string? Chat = null, string? Message = null);

/// <summary>The open chat, and the chats before it.</summary>
/// <param name="exists">The user can delete a chat that was open before.</param>
public sealed class Navigator(Func<string, bool> exists)
{
    /// <summary>The start of a link to a chat or a message, such as cofob-messenger://chat/ridge/r12.</summary>
    public const string Scheme = "cofob-messenger";

    readonly Stack<string> back = [];

    /// <summary>A new object after each step, so the same message can be shown again.</summary>
    public Route Route { get; private set; } = new();

    public bool CanGoBack => back.Any(exists);

    public event Action? Changed;

    public static string Address(string chat, string? message = null) => $"{Scheme}://chat/{chat}{(message is null ? "" : $"/{message}")}";

    public void Open(string chat, string? message = null)
    {
        // A message of the open chat is not a new place.
        if (chat != Route.Chat && Route.Chat is { } last) back.Push(last);
        Go(new(chat, message));
    }

    /// <summary>Goes to the list of the chats, not to the chat before this one.</summary>
    public void Close()
    {
        back.Clear();
        Go(new());
    }

    public void GoBack()
    {
        while (back.TryPop(out var chat))
        {
            if (!exists(chat)) continue;
            Go(new(chat));
            return;
        }
    }

    /// <summary>Opens a link of this app. The result is false for another address.</summary>
    public bool Follow(string address, Store store)
    {
        if (!Uri.TryCreate(address, UriKind.Absolute, out var uri) || uri.Scheme != Scheme) return false;
        var parts = uri.AbsolutePath.Trim('/').Split('/');
        if (store.Chat(parts[0]) is not null) Open(parts[0], parts.ElementAtOrDefault(1));
        else if (People.Find(parts[0]) is { } person) Open(store.ChatWith(person.Id));
        return true;
    }

    /// <summary>
    /// The address of a link that goes out of this app, or null if the app does not open it. The text of a message can come from
    /// anybody, so a relative address, a network folder, and the protocol of another app are not opened.
    /// </summary>
    public static Uri? External(string address)
    {
        if (address.StartsWith("//")) address = $"https:{address}";
        return Uri.TryCreate(address, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https" or "mailto" or "tel" ? uri : null;
    }

    void Go(Route route)
    {
        Route = route;
        Changed?.Invoke();
    }
}
