using System.Text.RegularExpressions;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>
/// The content of one message. A change of the message updates only its part, so a sound continues when a reaction comes.
/// </summary>
sealed partial class MessageView
{
    /// <summary>The largest width of a picture or a card.</summary>
    const double width = 320;

    static readonly string[] protocols = ["http", "https", "mailto", "tel", Navigator.Scheme];

    readonly Session session;
    readonly string chat;
    readonly List<Slot> slots = [];
    StackPanel? panel;

    public MessageView(Session session, string chat, Message message)
    {
        (this.session, this.chat, Message) = (session, chat, message);
        // Each part has the values that it shows, and a function that makes the element or changes the old one.
        Add(own => own.ForwardedFrom, (own, _) => own.ForwardedFrom is null ? null : new TextBlock { Text = $"Forwarded from {own.ForwardedFrom}", Tone = CfTone.Muted, Size = CfSize.Sm, TextWrapping = TextWrapping.Wrap });
        Add(own => (own.ReplyTo, session.Store.Message(chat, own.ReplyTo)), (own, _) => own.ReplyTo is null ? null : Quote(own.ReplyTo));
        Add(own => own.Photos, (own, _) => own.Photos.Count == 0 ? null : Photos(own.Photos));
        Add(own => own.Video, (own, _) => own.Video is null ? null : VideoPlayer(own.Video));
        Add(own => own.Voice, (own, _) => own.Voice is null ? null : VoicePlayer(own.Voice));
        Add(own => own.Files, (own, _) => own.Files.Count == 0 ? null : Attachments(session, own.Files));
        Add(own => own.Sticker, (own, _) => own.Sticker is null ? null : StickerButton(own.Sticker));
        Add(own => own.Text, (own, _) => own.Text.Length == 0 ? null : Format.IsLargeEmoji(own) ? LargeEmoji(own.Text) : Text(own.Text));
        Add(own => own.Poll, (own, old) => own.Poll is null ? null : Poll(own.Poll, old as CfPoll));
        Add(own => own.Link, (own, _) => own.Link is null ? null : LinkCard(session, own.Link));
        Add(own => own.Contact, (own, _) => People.Find(own.Contact) is { } person ? Contact(person) : null);
        Add(own => own.Place, (own, _) => own.Place is null ? null : Row(own.Place.Name, own.Place.Address, Icons.Create(Icons.Place), null));
        Add(own => own.Reactions, (own, old) => own.Reactions.Count == 0 ? null : Reactions(own.Reactions, old as CfReactions));
    }

    public Message Message { get; private set; }

    /// <summary>A message that is only a sticker or some emoji has no bubble.</summary>
    public static bool IsPlain(Message message) => message.ReplyTo is null && message.ForwardedFrom is null && (message.Sticker is not null || Format.IsLargeEmoji(message));

    /// <summary>The thread calls it each time when the message comes near the visible part.</summary>
    public UIElement Create()
    {
        panel = new StackPanel { Gap = CfGap.Sm };
        foreach (var slot in slots) slot.Clear();
        Show();
        return panel;
    }

    public void Update(Message message)
    {
        Message = message;
        if (panel is not null) Show();
    }

    void Add(Func<Message, object?> value, Func<Message, FrameworkElement?, FrameworkElement?> show) => slots.Add(new(value, show));

    void Show()
    {
        var index = 0;
        foreach (var slot in slots)
        {
            var old = slot.Element;
            if (slot.Update(Message) && slot.Element != old)
            {
                if (old is not null) panel!.Children.Remove(old);
                if (slot.Element is not null) panel!.Children.Insert(index, slot.Element);
            }
            if (slot.Element is not null) index++;
        }
    }

    sealed class Slot(Func<Message, object?> read, Func<Message, FrameworkElement?, FrameworkElement?> show)
    {
        object? value;
        bool isShown;

        public FrameworkElement? Element { get; private set; }

        public void Clear() => (Element, value, isShown) = (null, null, false);

        public bool Update(Message message)
        {
            var next = read(message);
            if (isShown && Equals(value, next)) return false;
            (value, isShown) = (next, true);
            Element = show(message, Element);
            return true;
        }
    }

    CfMessageQuote Quote(string id)
    {
        if (session.Store.Message(chat, id) is not { } original) return new() { Author = "Deleted message" };
        var quote = new CfMessageQuote { Author = Format.Author(session.Store.Chat(chat)!, original), Text = Format.Summary(original) };
        quote.Click += (_, _) => session.Navigator.Open(chat, id);
        return quote;
    }

    FrameworkElement Photos(IReadOnlyList<Photo> photos)
    {
        if (photos.Count > 1) return PhotoTiles(session, photos);
        var photo = photos[0];
        // A small photo does not get larger.
        var button = new Button { Style = (Style)Application.Current.Resources["PhotoButtonStyle"], MaxWidth = Math.Min(width, photo.Width) };
        button.Content = new CfImage { Source = session.Files.Picture(photo.Src, 640), AspectRatio = Math.Max(0.6, (double)photo.Width / photo.Height) };
        AutomationProperties.SetName(button, photo.Alt);
        button.Click += (_, _) => session.ShowPhotos(photos, 0);
        return button;
    }

    public static CfMediaGrid PhotoTiles(Session session, IReadOnlyList<Photo> photos)
    {
        var grid = new CfMediaGrid { Variant = CfMediaGridVariant.Tiles, MaxWidth = width };
        for (var index = 0; index < photos.Count; index++)
        {
            var place = index;
            var item = new CfMediaGridItem { Source = session.Files.Picture(photos[index].Src, 320), IsClickEnabled = true };
            AutomationProperties.SetName(item, photos[index].Alt);
            item.Click += (_, _) => session.ShowPhotos(photos, place);
            grid.Children.Add(item);
        }
        return grid;
    }

    CfVideoPlayer VideoPlayer(Video video)
    {
        var player = new CfVideoPlayer { Source = session.Files.AddressOf(video.Src), DurationHint = TimeSpan.FromSeconds(video.Duration), AspectRatio = 16.0 / 9, MaxWidth = width };
        AutomationProperties.SetName(player, video.Label);
        return session.OnlyOne(player);
    }

    CfAudioPlayer VoicePlayer(Voice voice)
    {
        var player = new CfAudioPlayer { Source = session.Files.Sound(voice), Waveform = voice.Waveform, DurationHint = TimeSpan.FromSeconds(voice.Duration), MinWidth = 240, MaxWidth = width };
        AutomationProperties.SetName(player, "Voice message");
        return session.OnlyOne(player);
    }

    public static CfAttachmentList Attachments(Session session, IReadOnlyList<FileItem> files)
    {
        var list = new CfAttachmentList
        {
            Items = files.Select(file => new CfAttachment(file.Id, file.Name, file.Size)).ToArray(),
            // The files of the first messages exist only as a name.
            IsItemClickEnabled = files.All(file => session.Files.Exists(file.Src)),
            MaxWidth = width,
        };
        list.ItemClick += async (_, item) => await session.Files.Open(files.First(file => file.Id == item.Id));
        return list;
    }

    Button StickerButton(string id)
    {
        var name = Stickers.Find(id)?.Label ?? "Unknown";
        var button = new Button { Style = (Style)Application.Current.Resources["PhotoButtonStyle"], Content = StickerPicture(id, 160) };
        AutomationProperties.SetName(button, $"{name} sticker, show source");
        button.Click += async (_, _) => await Dialogs.ShowSticker(session, id);
        return button;
    }

    /// <summary>A sticker. Without the network, its name is there.</summary>
    public static FrameworkElement StickerPicture(string id, double size, bool isStill = false)
    {
        var sticker = Stickers.Find(id);
        var name = new TextBlock { Text = sticker?.Label ?? "Sticker", TextWrapping = TextWrapping.Wrap, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Tone = CfTone.Muted };
        if (sticker is null) return name;
        var picture = new CfAnimatedSticker
        {
            Width = size,
            Height = size,
            Source = sticker.Source,
            FirstFrameSource = sticker.Picture,
            Playback = isStill ? CfStickerPlayback.Static : CfStickerPlayback.Auto,
            Placeholder = name,
        };
        AutomationProperties.SetName(picture, sticker.Label);
        return picture;
    }

    static TextBlock LargeEmoji(string text) => new() { Text = text, FontFamily = new("Segoe UI Emoji"), FontSize = 48, LineHeight = 60 };

    FrameworkElement Text(string text)
    {
        // Most messages have no marks, and the parser is not necessary for them.
        if (!Marks().IsMatch(text)) return new TextBlock { Text = text, TextWrapping = TextWrapping.Wrap, IsTextSelectionEnabled = true, Size = CfSize.Md };
        return new CfMarkdown
        {
            Source = Format.LinkNames(text),
            Size = CfProseSize.Full,
            HasLineBreaks = true,
            // The server of a picture would see the user.
            Features = CfMarkdownFeatures.TaskLists | CfMarkdownFeatures.Strikethrough | CfMarkdownFeatures.Autolinks,
            LinkProtocols = protocols,
            OpenLink = session.OpenLink,
        };
    }

    CfPoll Poll(Poll poll, CfPoll? old)
    {
        var view = old ?? new CfPoll { Question = poll.Question, IsMultiple = poll.Multiple, MinWidth = 240, MaxWidth = width };
        view.Options = poll.Options.Select(option => new CfPollOption(option.Id, option.Label, option.Votes)).ToArray();
        view.IsClosed = poll.Closed;
        if (!view.Value.SequenceEqual(poll.Vote)) view.Value = poll.Vote;
        if (old is null) view.ValueChanged += (_, value) => session.Store.Vote(chat, Message.Id, value);
        return view;
    }

    public static CfLinkPreview LinkCard(Session session, Link link) => new()
    {
        NavigateUri = new(link.Href),
        Title = link.Title,
        Description = link.Description,
        Site = link.Site,
        Source = session.Files.Picture(link.Image, 640),
        MaxWidth = width,
    };

    ListView Contact(Person person) =>
        Row(person.Name, person.Phone, Parts.Avatar(person), () => session.Navigator.Open(session.Store.ChatWith(person.Id)));

    /// <summary>A line with a title and a text. With an action, a person can press it.</summary>
    static ListView Row(string title, string text, UIElement leading, Action? open)
    {
        var list = new ListView
        {
            Items = { new CfListItem { Label = title, Description = text, Leading = leading } },
            IsItemClickEnabled = open is not null,
        };
        Cf.SetListVariant(list, CfListVariant.Plain);
        AutomationProperties.SetName(list, title);
        list.ItemClick += (_, _) => open?.Invoke();
        return list;
    }

    CfReactions Reactions(IReadOnlyList<Reaction> reactions, CfReactions? old)
    {
        var view = old ?? new CfReactions();
        view.Items = reactions.Select(reaction => new CfReaction(
            reaction.Emoji, EmojiList.Label(reaction.Emoji), reaction.Emoji, reaction.People.Count, reaction.People.Contains(People.Me),
            string.Join(", ", reaction.People.Select(People.FirstName)))).ToArray();
        if (old is null) view.Toggled += (_, reaction) => session.Store.ToggleReaction(chat, Message.Id, reaction.Id);
        return view;
    }

    [GeneratedRegex(@"[*_~`#>\[\]|<\\@]|https?:|www\.|^\s*(?:[-+]|\d+[.)])\s|\n\n", RegexOptions.Multiline)]
    private static partial Regex Marks();
}
