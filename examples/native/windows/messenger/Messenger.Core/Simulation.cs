namespace Cofob.Messenger;

/// <summary>The other people. They read, write, answer, and react. The same steps always have the same result.</summary>
public sealed class Simulation
{
    static readonly string[] toQuestion = ["Yes, that works for me.", "I am not sure. I will look and write to you.", "Tomorrow after ten is better."];
    static readonly string[] toText = ["Good.", "Thanks, I have it.", "Fine for me.", "I will do that today.", "Let us do it like that."];
    static readonly string[] toPhotos = ["Nice light. Where is that?", "I like the first one."];

    readonly Store store;
    readonly IClock clock;
    readonly Dictionary<string, IDisposable> tasks = [];

    /// <summary>Messages that come without a message of the user. The list ends, so the app becomes quiet.</summary>
    readonly (int Seconds, Action Run)[] events;

    public Simulation(Store store, IClock clock)
    {
        (this.store, this.clock) = (store, clock);
        events =
        [
            (8, () => Write("mei", "mei", new() { Text = "And the adapter, if you have it." })),
            (14, () => Write("ridge", "tomas", new() { Text = "I bring coffee for all." })),
            (16, () => store.ToggleReaction("ridge", "r19", "👍", "ada")),
            (22, () => Write("frontend", "sam", new() { Text = "The release is out. The notes are in the channel." })),
            (12, () => Receive("releases", "channel", new() { Text = "**5.3**\n\n- The date field accepts a range" })),
            (25, () => Write("ada", "ada", new() { Photos = [new("media/coast.jpg", 1200, 800, "Calm bay with green hills")], Text = "And now it is sunny." })),
            (30, () => Write("ridge", "mei", new() { Text = "Then I am at the station at 7:30." })),
            (20, () => Receive("trails", "channel", new() { Text = "**High pass:** open again. Ice in the morning." })),
        ];
        store.Delivered += Respond;
    }

    /// <summary>Another person wrote a message.</summary>
    public event Action<Chat, Message>? Received;

    /// <summary>Starts the events, or continues after the last one.</summary>
    public void Start()
    {
        if (store.Events >= events.Length) return;
        var (seconds, run) = events[store.Events];
        Schedule("event", TimeSpan.FromSeconds(seconds), () =>
        {
            if (store.Settings.Activity)
            {
                run();
                store.CountEvent();
            }
            Start();
        }, true);
    }

    /// <summary>One task for each key. A new one replaces it.</summary>
    void Schedule(string key, TimeSpan delay, Action task, bool isAlways = false)
    {
        if (tasks.Remove(key, out var old)) old.Dispose();
        tasks[key] = clock.After(delay, () =>
        {
            tasks.Remove(key);
            if (isAlways || store.Settings.Activity) task();
        });
    }

    void Receive(string id, string author, Message content)
    {
        if (store.Chat(id) is null) return;
        var message = store.AddMessage(id, content with { Author = author });
        Received?.Invoke(store.Chat(id)!, message);
    }

    void Write(string chat, string author, Message content)
    {
        if (store.Chat(chat) is null) return;
        store.SetTyping(chat, author, true);
        clock.After(TimeSpan.FromMilliseconds(1200 + content.Text.Length * 25), () =>
        {
            store.SetTyping(chat, author, false);
            Receive(chat, author, content);
        });
    }

    static string Answer(Message message, int count)
    {
        string[] list = message switch
        {
            { Photos.Count: > 0 } => toPhotos,
            { Files.Count: > 0 } => ["Thanks. I will read it this evening."],
            { Voice: not null } => ["I am in a meeting. I will listen to it later."],
            { Place: not null } => ["I know this place. See you there."],
            { Poll: not null } => ["I voted."],
            { Sticker: not null } => ["😄"],
            _ => message.Text.Contains('?') ? toQuestion : toText,
        };
        return list[count % list.Length];
    }

    void Respond(string id, Message message)
    {
        var chat = store.Chat(id);
        var active = chat?.Members.Select(member => People.Find(member.Id)).OfType<Person>().Where(person => person.IsOnline).ToArray() ?? [];
        if (active.Length == 0) return;
        var count = store.Messages(id).Count(own => own.IsMine);
        var person = (active.FirstOrDefault(person => message.Text.Contains($"@{person.Username}")) ?? active[count % active.Length]).Id;
        Schedule($"read {id}", TimeSpan.FromMilliseconds(900), () =>
        {
            foreach (var own in store.Messages(id).TakeLast(20).Where(own => own is { IsMine: true, Status: MessageStatus.Sent }).ToArray())
            {
                store.UpdateMessage(id, own.Id, sent => sent with { Status = MessageStatus.Read });
            }
        });
        if (message.Poll is not null)
        {
            Schedule($"vote {message.Id}", TimeSpan.FromMilliseconds(1600), () => store.UpdateMessage(id, message.Id, own => own with
            {
                Poll = own.Poll! with { Options = [.. own.Poll.Options.Select((option, index) => index == count % own.Poll.Options.Count ? option with { Votes = option.Votes + 1 } : option)] },
            }));
        }
        if (count % 3 == 0)
        {
            Schedule($"react {message.Id}", TimeSpan.FromMilliseconds(1800), () =>
            {
                if (store.Message(id, message.Id) is not null) store.ToggleReaction(id, message.Id, "👍", person);
            });
        }
        Schedule($"answer {id}", TimeSpan.FromMilliseconds(2200), () =>
            Write(id, person, new() { Text = Answer(message, count), ReplyTo = chat!.Kind == ChatKind.Group ? message.Id : null }));
    }
}
