namespace Cofob.Messenger;

public sealed record Person(string Id, string Name, string Username, string Phone, string About = "", TimeSpan? LastSeen = null)
{
    /// <summary>A person who is not online was last seen some time before now.</summary>
    public bool IsOnline => LastSeen is null;

    public string FirstName => Id == People.Me ? "You" : Name.Split(' ')[0];
}

public enum ChatKind
{
    Person,
    Group,
    Channel,

    /// <summary>The notes of the user.</summary>
    Saved,
}

public enum Role
{
    Member,
    Admin,
    Owner,
}

public sealed record Member(string Id, Role Role = Role.Member);

public sealed record Chat
{
    public required string Id { get; init; }
    public ChatKind Kind { get; init; }
    public required string Title { get; init; }
    public string About { get; init; } = "";

    /// <summary>The source of a picture. Without it, the avatar shows the first letters.</summary>
    public string? Image { get; init; }

    /// <summary>The people of a group, without the user. The chat with a person has one.</summary>
    public IReadOnlyList<Member> Members { get; init; } = [];

    public int Subscribers { get; init; } = 1;
    public bool Pinned { get; init; }
    public bool Muted { get; init; }
    public bool Archived { get; init; }

    /// <summary>Messages after this time are new.</summary>
    public DateTimeOffset ReadTime { get; init; }

    public bool MarkedUnread { get; init; }
    public string Draft { get; init; } = "";

    /// <summary>The message that the next message answers. It stays with the draft.</summary>
    public string? ReplyTo { get; init; }

    public IReadOnlyList<string> PinnedMessages { get; init; } = [];

    public bool CanWrite => Kind != ChatKind.Channel;
}

public enum MessageStatus
{
    None,
    Sending,
    Sent,
    Read,
    Failed,
}

public sealed record Photo(string Src, int Width, int Height, string Alt);

public sealed record Video(string Src, string Label, double Duration);

public sealed record FileItem(string Id, string Name, long Size, string? Src = null);

public sealed record Voice(string Src, double Duration, IReadOnlyList<double> Waveform = null!);

public sealed record PollOption(string Id, string Label, int Votes = 0);

public sealed record Poll(string Question, IReadOnlyList<PollOption> Options, bool Multiple = false, bool Closed = false)
{
    /// <summary>The options that the user selected.</summary>
    public IReadOnlyList<string> Vote { get; init; } = [];
}

public sealed record Link(string Href, string Title, string Description, string Site, string? Image = null);

public sealed record Place(string Name, string Address);

public sealed record Reaction(string Emoji, IReadOnlyList<string> People);

public sealed record Message
{
    public string Id { get; init; } = "";
    public string Author { get; init; } = People.Me;
    public DateTimeOffset Time { get; init; }

    /// <summary>Markdown.</summary>
    public string Text { get; init; } = "";

    public IReadOnlyList<Photo> Photos { get; init; } = [];
    public Video? Video { get; init; }
    public IReadOnlyList<FileItem> Files { get; init; } = [];
    public Voice? Voice { get; init; }

    /// <summary>The key of a sticker in <see cref="Stickers"/>.</summary>
    public string? Sticker { get; init; }

    public Poll? Poll { get; init; }
    public Link? Link { get; init; }

    /// <summary>The key of a person.</summary>
    public string? Contact { get; init; }

    public Place? Place { get; init; }

    /// <summary>The key of a message of the same chat.</summary>
    public string? ReplyTo { get; init; }

    /// <summary>The name of the first author.</summary>
    public string? ForwardedFrom { get; init; }

    /// <summary>The text is a note in the center, such as "Ada created the group".</summary>
    public bool Event { get; init; }

    public bool Edited { get; init; }
    public MessageStatus Status { get; init; }
    public IReadOnlyList<Reaction> Reactions { get; init; } = [];

    public bool IsMine => Author == People.Me;

    public bool CanEdit => IsMine && !Event && ForwardedFrom is null && Text.Length > 0;
}

public sealed record Folder(string Id, string Name, IReadOnlyList<string> Chats);

public enum Theme
{
    Light,
    Dark,
    System,
}

public enum Density
{
    Comfortable,
    Compact,
    Dense,
}

public sealed record Settings
{
    /// <summary>Notifications of Windows.</summary>
    public bool Notify { get; init; }

    /// <summary>The other people answer, write, and read.</summary>
    public bool Activity { get; init; } = true;

    public bool AnimatedStickers { get; init; } = true;
    public Theme Theme { get; init; } = Theme.System;
    public Density Density { get; init; } = Density.Compact;
}
