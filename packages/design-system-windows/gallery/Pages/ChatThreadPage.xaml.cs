using System.Collections.ObjectModel;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media.Imaging;

namespace Cofob.Gallery.Pages;

public sealed partial class ChatThreadPage : GalleryPage
{
    public ChatThreadPage()
    {
        InitializeComponent();
        ShowLong(all.Length);
    }

    static DateTimeOffset At(int day, int hour, int minute) => new(2026, 7, day, hour, minute, 0, TimeSpan.Zero);

    public TimeZoneInfo Utc { get; } = TimeZoneInfo.Utc;

    public TimeZoneInfo Berlin { get; } = TimeZoneInfo.FindSystemTimeZoneById("Europe/Berlin");

    public IReadOnlyList<CfChatMessage> Basic { get; } = new CfChatMessage[]
    {
        new("1", "Mira", "The build is green again.") { Timestamp = "09:41" },
        new("2", "Mira", "Can you review the notes?") { Timestamp = "09:42" },
        new("3", "Jonas", "Yes, I will do it before lunch.") { Timestamp = "09:44", IsOwn = true },
    };

    public IReadOnlyList<CfChatMessage> Avatars { get; } = new CfChatMessage[]
    {
        new("1", "Fox", "I am at the gate.") { Avatar = new BitmapImage(new("ms-appx:///Assets/fox.png")) },
    };

    public IReadOnlyList<CfChatMessage> Links { get; } = new CfChatMessage[]
    {
        new("1", "Mira", "The report is ready.") { Link = new("https://example.com/reports/july"), LinkLabel = "July report" },
        new("2", "Jonas") { Link = new("https://example.com/"), IsOwn = true },
    };

    public IReadOnlyList<CfChatMessage> Tips { get; } = new CfChatMessage[]
    {
        new("1", "Jonas", "Press / to search.")
        {
            Content = () => new RichTextBlock
            {
                Blocks =
                {
                    new Paragraph
                    {
                        Inlines = { new Run { Text = "Press " }, new InlineUIContainer { Child = new CfKbd { Keys = "/" } }, new Run { Text = " to search." } },
                    },
                },
            },
        },
    };

    public IReadOnlyList<CfChatMessage> Route { get; } = new CfChatMessage[]
    {
        new("route", "Ada", "Here is the route.")
        {
            Time = At(19, 9, 41),
            Content = () => new StackPanel
            {
                Gap = CfGap.Sm,
                Children =
                {
                    new TextBlock { Text = "Here is the route." },
                    new CfLinkPreview
                    {
                        Title = "Ten short walks",
                        Description = "Routes that start at a station.",
                        Site = "walks.example",
                        NavigateUri = new("https://example.com/walks"),
                    },
                    new CfReactions { Items = new CfReaction[] { new("thumbs-up", "Thumbs up", "👍", 3) } },
                },
            },
        },
        new("answer", "Jonas", "Thank you!")
        {
            IsOwn = true,
            Time = At(19, 9, 42),
            Content = () => new StackPanel
            {
                Gap = CfGap.Sm,
                Children = { new CfMessageQuote { Author = "Ada", Text = "Here is the route." }, new TextBlock { Text = "Thank you!" } },
            },
        },
    };

    public IReadOnlyList<CfChatMessage> Dates { get; } = new CfChatMessage[]
    {
        new("1", "Mira", "The build is green again.") { Time = At(19, 16, 20) },
        new("2", "Mira", "I will release it now.") { Time = At(20, 7, 5) },
        new("3", "Jonas", "Good.") { Time = At(20, 7, 12), IsOwn = true },
    };

    public Func<DateOnly, string?> Today { get; } = day => day == new DateOnly(2026, 7, 20) ? "Today" : null;

    public IReadOnlyList<CfChatMessage> Meeting { get; } = new CfChatMessage[] { new("1", "Jonas", "When do we meet?") { IsOwn = true } };

    public IReadOnlyList<string> Writers { get; } = new[] { "Mira", "Ada" };

    public IReadOnlyList<CfChatMessage> Sent => sent;

    readonly ObservableCollection<CfChatMessage> sent =
    [
        new("1", "Jonas", "I am on the train.") { Timestamp = "09:41", IsOwn = true, Status = CfMessageStatus.Sent },
        new("2", "Jonas", "I will be late.") { Timestamp = "09:44", IsOwn = true, Status = CfMessageStatus.Failed },
    ];

    async void SendAgain(object? sender, CfChatMessage message)
    {
        sent[1] = message with { Status = CfMessageStatus.Sending };
        await Task.Delay(1000);
        sent[1] = message with { Status = CfMessageStatus.Sent };
    }

    public IReadOnlyList<CfChatMessage> Team { get; } = new CfChatMessage[]
    {
        new("1", "Mira", "The meeting is at ten."),
        new("2", "Jonas", "I will be there.") { IsOwn = true },
    };

    public Func<CfChatMessage, UIElement?> AnswerButton => message =>
    {
        var button = new Button { Content = "Answer", Size = CfSize.Sm, Variant = CfVariant.Ghost };
        AutomationProperties.SetName(button, $"Answer {message.Author}");
        button.Click += (_, _) => Answered.Text = $"Answer to: {message.Text}";
        return button;
    };

    public Func<CfChatMessage, FlyoutBase?> AnswerMenu => message =>
    {
        var item = new MenuFlyoutItem { Text = "Answer" };
        item.Click += (_, _) => Answered.Text = $"Answer to: {message.Text}";
        return new MenuFlyout { Items = { item } };
    };

    static CfChatMessage Mira(int number, string text) => new($"{number}", "Mira", text);

    public IReadOnlyList<CfChatMessage> Run => run;

    readonly ObservableCollection<CfChatMessage> run =
    [
        Mira(0, "The tests run."),
        Mira(1, "Two tests fail."),
        Mira(2, "I look at the log."),
        Mira(3, "The port is in use."),
        Mira(4, "I changed the port."),
        Mira(5, "All tests pass."),
    ];

    void LoadOlder(object sender, RoutedEventArgs args)
    {
        for (var index = 0; index < 3; index++) run.Insert(0, Mira(int.Parse(Run[0].Id) - 1, "An older message."));
    }

    void Receive(object sender, RoutedEventArgs args) => run.Add(Mira(int.Parse(Run[^1].Id) + 1, "The next run starts."));

    static Task<bool> Add(ObservableCollection<CfChatMessage> messages, string text, bool isOwn = true)
    {
        messages.Add(new($"{messages.Count + 1}", isOwn ? "Jonas" : "Mira", text) { IsOwn = isOwn });
        return Task.FromResult(true);
    }

    public IReadOnlyList<CfChatMessage> SupportMessages => support;

    readonly ObservableCollection<CfChatMessage> support = [new("1", "Mira", "Hello. What is the order number?")];

    public Func<string, Task<bool>> SendToSupport => text =>
    {
        Answer();
        return Add(support, text);

        async void Answer()
        {
            Support.Typing = Writer;
            await Task.Delay(1500);
            Support.Typing = null;
            await Add(support, "Thank you. I will check it.", false);
        }
    };

    public IReadOnlyList<CfChatMessage> Tests => tests;

    readonly ObservableCollection<CfChatMessage> tests =
    [
        new("1", "Mira", "The tests run."),
        new("2", "Mira", "Two tests fail."),
        new("3", "Jonas", "The port is in use.") { IsOwn = true },
        new("4", "Mira", "All tests pass."),
    ];

    public Func<string, Task<bool>> SendToTests => text => Add(tests, text);

    public CfChatLabels German { get; } = new()
    {
        Sending = "Wird gesendet",
        Sent = "Gesendet",
        Failed = "Nicht gesendet",
        Retry = "Erneut senden",
        NewMessages = "Neue Nachrichten",
        LatestMessages = "Neueste Nachrichten",
        Typing = names => $"{string.Join(", ", names)} schreibt",
    };

    public IReadOnlyList<CfChatMessage> Late => late;

    readonly ObservableCollection<CfChatMessage> late =
    [
        new("1", "Jonas", "Ich komme später.") { Time = At(20, 7, 12), IsOwn = true, Status = CfMessageStatus.Failed },
    ];

    public IReadOnlyList<string> Writer { get; } = new[] { "Mira" };

    void SendTrip(object? sender, CfChatMessage message) => late[0] = message with { Status = CfMessageStatus.Sent };

    public IReadOnlyList<CfChatMessage> Walk { get; } = new CfChatMessage[]
    {
        new("joined", "Ada", "Ada joined the group") { Variant = CfMessageVariant.Event },
        new("photo", "Ada", "Red heart")
        {
            Variant = CfMessageVariant.Plain,
            Content = () => new Image { Width = 100, Height = 100, Source = new BitmapImage(new("ms-appx:///Assets/heart.png")) },
        },
        new("plan", "Jonas", "We start at eleven.") { IsOwn = true, IsEdited = true, Status = CfMessageStatus.Read, Time = At(19, 9, 41) },
    };

    public IReadOnlyList<CfChatMessage> Home { get; } = new CfChatMessage[]
    {
        new("1", "Ada", "Are you at home?"),
        new("2", "Jonas", "In ten minutes.") { IsOwn = true },
    };

    public IReadOnlyList<CfChatMessage> Garden { get; } =
        Enumerable.Range(1, 12).Select(number => new CfChatMessage($"{number}", number % 3 == 1 ? "Noor" : "Ada", $"Message {number}")).ToArray();

    public IReadOnlyList<CfChatMessage> HouseMessages { get; } = new CfChatMessage[]
    {
        new("1", "Ada", "The door code is 4711."),
        new("2", "Jonas", "Thank you.") { IsOwn = true },
    };

    public IReadOnlyList<string> Chosen { get; } = new[] { "1" };

    void ShowSelection(object? sender, IReadOnlyList<string> selected) => Selection.Text = $"{selected.Count} selected";

    readonly CfChatMessage[] all = [.. Enumerable.Range(1, 2000)
        .Select(number => new CfChatMessage($"{number}", number % 5 == 1 ? "Jonas" : "Ada", $"Message {number}") { IsOwn = number % 5 == 1 })];

    int start;

    void ShowLong(int value)
    {
        start = Math.Clamp(value, 0, all.Length - 80);
        Long.Messages = all[start..(start + 80)];
        Long.HasOlder = start > 0;
        Long.HasNewer = start < all.Length - 80;
    }

    void LoadLongOlder(object? sender, EventArgs args) => ShowLong(start - 40);

    void LoadNewer(object? sender, EventArgs args) => ShowLong(start + 40);

    void ShowEnd(object? sender, EventArgs args) => ShowLong(all.Length);
}
