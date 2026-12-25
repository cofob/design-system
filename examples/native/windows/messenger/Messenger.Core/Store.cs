using System.Collections.Immutable;
using System.Text.RegularExpressions;

namespace Cofob.Messenger;

/// <summary>The new messages of a chat.</summary>
/// <param name="First">The key of the first one.</param>
public sealed record Unread(int Count, bool HasMention, string? First);

/// <summary>The state of the app, and all changes of it. The views show it again after <see cref="Changed"/>.</summary>
public sealed partial class Store
{
    static readonly TimeSpan deliveryTime = TimeSpan.FromMilliseconds(600);

    readonly IClock clock;
    readonly Func<bool> isOnline;
    Seed seed;
    ImmutableDictionary<string, Chat> chats = null!;
    ImmutableDictionary<string, IReadOnlyList<Message>> messages = null!;
    IDisposable? saving;

    /// <param name="clock">The time.</param>
    /// <param name="storage">The place of the saved state.</param>
    /// <param name="isOnline">Without a network, a message gets the status Failed.</param>
    public Store(IClock clock, Storage storage, Func<bool> isOnline)
    {
        (this.clock, Storage, this.isOnline) = (clock, storage, isOnline);
        Load();
    }

    public Storage Storage { get; }

    public DateTimeOffset Now => clock.Now;

    /// <summary>Runs an action later. Dispose cancels it.</summary>
    public IDisposable After(TimeSpan delay, Action action) => clock.After(delay, action);

    public DateTimeOffset SeededAt { get; private set; }

    public IReadOnlyList<Folder> Folders { get; private set; } = [];

    public Settings Settings { get; private set; } = new();

    /// <summary>The keys of the people who write now, for each chat.</summary>
    public ImmutableDictionary<string, IReadOnlyList<string>> Typing { get; private set; } = ImmutableDictionary<string, IReadOnlyList<string>>.Empty;

    /// <summary>The number of messages that came without a message of the user.</summary>
    public int Events { get; private set; }

    /// <summary>The last chat of a wide window.</summary>
    public string LastChat { get; private set; } = "ridge";

    /// <summary>False if the app cannot save.</summary>
    public bool IsSaved { get; private set; } = true;

    public event Action? Changed;

    /// <summary>The user sent a message, and it arrived.</summary>
    public event Action<string, Message>? Delivered;

    // ---- Reading ----

    public IEnumerable<Chat> Chats => chats.Values;

    public Chat? Chat(string? id) => id is null ? null : chats.GetValueOrDefault(id);

    public IReadOnlyList<Message> Messages(string chat) => messages.GetValueOrDefault(chat) ?? [];

    public Message? Message(string chat, string? id) => id is null ? null : Messages(chat).FirstOrDefault(message => message.Id == id);

    public IReadOnlyList<string> TypingIn(string chat) => Typing.GetValueOrDefault(chat) ?? [];

    /// <summary>Pinned chats first, then the chats with the last messages.</summary>
    public IEnumerable<Chat> SortedChats => chats.Values.OrderByDescending(chat => chat.Pinned)
        .ThenByDescending(chat => Messages(chat.Id) is { Count: > 0 } list ? list[^1].Time : default);

    public bool IsEmpty(Chat chat) => Messages(chat.Id).Count == 0 && chat.Draft.Length == 0;

    public Unread UnreadOf(Chat chat)
    {
        var (count, hasMention, first) = (0, false, (string?)null);
        var list = Messages(chat.Id);
        for (var index = list.Count - 1; index >= 0 && list[index].Time > chat.ReadTime; index--)
        {
            var message = list[index];
            if (message.IsMine || message.Event) continue;
            (count, first) = (count + 1, message.Id);
            hasMention |= Mention().IsMatch(message.Text);
        }
        return new(count, hasMention, first);
    }

    public bool IsUnread(Chat chat) => chat.MarkedUnread || UnreadOf(chat).Count > 0;

    /// <summary>The number of new messages in the title of the window.</summary>
    public int UnreadCount => chats.Values.Where(chat => !chat.Muted && !chat.Archived).Sum(chat => UnreadOf(chat).Count);

    // ---- Chats ----

    public void Update(string id, Func<Chat, Chat> change)
    {
        if (Chat(id) is not { } chat || change(chat) is var next && ReferenceEquals(next, chat)) return;
        chats = chats.SetItem(id, next);
        Publish();
    }

    public void MarkRead(string id)
    {
        var last = Messages(id) is { Count: > 0 } list ? list[^1].Time : default;
        Update(id, chat => chat.ReadTime >= last && !chat.MarkedUnread ? chat
            : chat with { ReadTime = last > chat.ReadTime ? last : chat.ReadTime, MarkedUnread = false });
    }

    public void OpenedChat(string id)
    {
        if (LastChat == id || Chat(id) is null) return;
        LastChat = id;
        Publish();
    }

    /// <summary>The key of the chat with a person. The chat is new if the user deleted it.</summary>
    public string ChatWith(string person)
    {
        if (person == People.Me) return "saved";
        if (Chat(person) is null) Add(new() { Id = person, Title = People.Name(person), Members = [new(person)] });
        return person;
    }

    void Add(Chat chat)
    {
        chats = chats.SetItem(chat.Id, chat with { ReadTime = Now });
        Publish();
    }

    /// <summary>Returns the key of the group.</summary>
    public string CreateGroup(string title, IEnumerable<string> members)
    {
        var id = $"group-{CreateId()}";
        Add(new() { Id = id, Kind = ChatKind.Group, Title = title, Members = [.. members.Select(member => new Member(member))] });
        AddMessage(id, new() { Event = true, Text = "You created the group" });
        return id;
    }

    public void RemoveMember(string chat, string person)
    {
        Update(chat, own => own with { Members = [.. own.Members.Where(member => member.Id != person)] });
        AddMessage(chat, new() { Event = true, Text = $"You removed {People.FirstName(person)}" });
    }

    public void AddMembers(string chat, IReadOnlyList<string> people)
    {
        if (people.Count == 0) return;
        Update(chat, own => own with { Members = [.. own.Members, .. people.Select(id => new Member(id))] });
        AddMessage(chat, new() { Event = true, Text = $"You added {string.Join(", ", people.Select(People.FirstName))}" });
    }

    /// <summary>Returns an action that puts the chat back.</summary>
    public Action DeleteChat(string id)
    {
        var (chat, list) = (Chat(id), Messages(id));
        chats = chats.Remove(id);
        messages = messages.SetItem(id, []);
        Publish();
        return () =>
        {
            if (chat is null) return;
            chats = chats.SetItem(id, chat);
            messages = messages.SetItem(id, list);
            Publish();
        };
    }

    // ---- Messages ----

    void SetMessages(string chat, Func<IReadOnlyList<Message>, IReadOnlyList<Message>> change)
    {
        messages = messages.SetItem(chat, change(Messages(chat)));
        Publish();
    }

    public void UpdateMessage(string chat, string id, Func<Message, Message> change) =>
        SetMessages(chat, list => [.. list.Select(message => message.Id == id ? change(message) : message)]);

    /// <summary>Adds a message with a new key and the time now.</summary>
    public Message AddMessage(string chat, Message message)
    {
        // Two messages of the same moment keep their order.
        var time = Now;
        if (Messages(chat) is { Count: > 0 } list && list[^1].Time >= time) time = list[^1].Time.AddMilliseconds(1);
        var added = message with { Id = CreateId(), Time = time };
        SetMessages(chat, list => [.. list, added]);
        return added;
    }

    public void Send(string id, Message content)
    {
        if (Chat(id) is not { } chat) return;
        var added = AddMessage(id, content with { Author = People.Me, Status = MessageStatus.Sending, ReplyTo = chat.ReplyTo });
        Update(id, own => own with { Draft = "", ReplyTo = null, ReadTime = added.Time, Archived = false });
        Deliver(id, added.Id);
    }

    public void Retry(string chat, string id)
    {
        UpdateMessage(chat, id, message => message with { Status = MessageStatus.Sending });
        Deliver(chat, id);
    }

    void Deliver(string chat, string id) => clock.After(deliveryTime, () =>
    {
        if (Message(chat, id) is null) return;
        var isSent = isOnline();
        UpdateMessage(chat, id, message => message with { Status = isSent ? MessageStatus.Sent : MessageStatus.Failed });
        if (isSent) Delivered?.Invoke(chat, Message(chat, id)!);
    });

    public void Edit(string chat, string id, string text)
    {
        if (Message(chat, id)?.Text != text) UpdateMessage(chat, id, message => message with { Text = text, Edited = true });
    }

    /// <summary>Returns an action that puts the messages back.</summary>
    public Action Delete(string chat, IReadOnlyList<string> ids)
    {
        var deleted = Messages(chat).Where(message => ids.Contains(message.Id)).ToArray();
        SetMessages(chat, list => [.. list.Where(message => !ids.Contains(message.Id))]);
        return () => SetMessages(chat, list => [.. list.Concat(deleted).OrderBy(message => message.Time)]);
    }

    public void Forward(string from, IReadOnlyList<string> ids, string to)
    {
        if (Chat(from) is not { } chat) return;
        foreach (var message in Messages(from).Where(message => ids.Contains(message.Id)).ToArray())
        {
            Send(to, message with
            {
                Poll = message.Poll is { } poll ? poll with { Vote = [] } : null,
                ForwardedFrom = message.ForwardedFrom ?? Format.Author(chat, message),
                Event = false,
                Edited = false,
                Reactions = [],
            });
        }
    }

    public void ToggleReaction(string chat, string id, string emoji, string person = People.Me) => UpdateMessage(chat, id, message =>
    {
        var people = message.Reactions.FirstOrDefault(reaction => reaction.Emoji == emoji)?.People;
        if (people is null) return message with { Reactions = [.. message.Reactions, new(emoji, [person])] };
        IReadOnlyList<string> next = people.Contains(person) ? [.. people.Where(own => own != person)] : [.. people, person];
        // A known emoji keeps its place in the row.
        return message with
        {
            Reactions = [.. message.Reactions.Select(reaction => reaction.Emoji == emoji ? new(emoji, next) : reaction).Where(reaction => reaction.People.Count > 0)],
        };
    });

    public void TogglePin(string chat, string id) => Update(chat, own => own with
    {
        PinnedMessages = own.PinnedMessages.Contains(id) ? [.. own.PinnedMessages.Where(pinned => pinned != id)] : [.. own.PinnedMessages, id],
    });

    public void Vote(string chat, string id, IReadOnlyList<string> options) =>
        UpdateMessage(chat, id, message => message with { Poll = message.Poll! with { Vote = options } });

    internal void SetTyping(string chat, string person, bool isTyping)
    {
        var others = TypingIn(chat).Where(id => id != person);
        Typing = Typing.SetItem(chat, isTyping ? [.. others, person] : [.. others]);
        Publish();
    }

    // ---- Folders and settings ----

    public void ToggleFolder(string folder, string chat) => SetFolders(Folders.Select(item => item.Id != folder ? item
        : item with { Chats = item.Chats.Contains(chat) ? [.. item.Chats.Where(id => id != chat)] : [.. item.Chats, chat] }));

    public void AddFolder(string name) => SetFolders(Folders.Append(new($"folder-{CreateId()}", name, [])));

    public void RemoveFolder(string id) => SetFolders(Folders.Where(folder => folder.Id != id));

    void SetFolders(IEnumerable<Folder> next)
    {
        Folders = [.. next];
        Publish();
    }

    public void Change(Func<Settings, Settings> change)
    {
        Settings = change(Settings);
        Publish();
    }

    internal void CountEvent()
    {
        Events++;
        Publish();
    }

    // ---- Saving ----

    static string CreateId() => Guid.NewGuid().ToString("N")[..8];

    void Publish()
    {
        saving ??= clock.After(TimeSpan.FromMilliseconds(300), Save);
        Changed?.Invoke();
    }

    [System.Diagnostics.CodeAnalysis.MemberNotNull(nameof(seed))]
    void Load()
    {
        var saved = Storage.Read();
        SeededAt = saved?.SeededAt ?? Now;
        seed = Seed.Create(SeededAt);
        var lists = seed.Messages.ToImmutableDictionary();
        foreach (var id in (saved?.Changed.Keys ?? []).Union(saved?.Removed.Keys ?? []))
        {
            var removed = saved!.Removed.GetValueOrDefault(id)?.ToHashSet() ?? [];
            // The app closed before a message with the status Sending was sent.
            var changed = (saved.Changed.GetValueOrDefault(id) ?? []).ToDictionary(message => message.Id,
                message => message.Status == MessageStatus.Sending ? message with { Status = MessageStatus.Failed } : message);
            var known = (lists.GetValueOrDefault(id) ?? []).Where(message => !removed.Contains(message.Id))
                .Select(message => changed.Remove(message.Id, out var change) ? change : message).ToArray();
            lists = lists.SetItem(id, [.. known.Concat(changed.Values).OrderBy(message => message.Time)]);
        }
        messages = lists;
        chats = (saved?.Chats ?? seed.Chats).ToImmutableDictionary();
        Folders = saved?.Folders ?? seed.Folders;
        Settings = saved?.Settings ?? new();
        Events = saved?.Events ?? 0;
        LastChat = saved?.LastChat ?? "ridge";
        Typing = Typing.Clear();
    }

    /// <summary>Saves the last changes, also before the app closes.</summary>
    public void Save()
    {
        if (saving is null) return;
        saving.Dispose();
        saving = null;
        var changed = new Dictionary<string, Message[]>();
        var removed = new Dictionary<string, string[]>();
        foreach (var (id, list) in messages)
        {
            var original = seed.Messages.GetValueOrDefault(id) ?? [];
            if (ReferenceEquals(list, original)) continue;
            var known = original.ToHashSet(ReferenceEqualityComparer.Instance);
            var ids = list.Select(message => message.Id).ToHashSet();
            changed[id] = [.. list.Where(message => !known.Contains(message))];
            removed[id] = [.. original.Where(message => !ids.Contains(message.Id)).Select(message => message.Id)];
        }
        var isSaved = Storage.Write(new()
        {
            SeededAt = SeededAt, Chats = chats, Changed = changed, Removed = removed, Folders = Folders, Settings = Settings, Events = Events, LastChat = LastChat,
        });
        if (isSaved == IsSaved) return;
        IsSaved = isSaved;
        Changed?.Invoke();
    }

    /// <summary>Starts again with the first data. The theme and the density stay.</summary>
    public void Reset()
    {
        var settings = Settings;
        saving?.Dispose();
        saving = null;
        Storage.Clear();
        Load();
        Settings = new() { Theme = settings.Theme, Density = settings.Density };
        Publish();
    }

    [GeneratedRegex(@"(^|\s)@robin\b")]
    private static partial Regex Mention();
}
