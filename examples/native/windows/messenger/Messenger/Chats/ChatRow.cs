using System.ComponentModel;
using System.Runtime.CompilerServices;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.Messenger.UI;

/// <summary>The signs at the end of a row.</summary>
public sealed record ChatMarks(int Unread, bool HasMention, bool IsMuted, bool IsMarkedUnread, bool IsPinned);

/// <summary>What the list shows of a chat. Only the properties that changed update the row.</summary>
public sealed partial class ChatRow(string id) : INotifyPropertyChanged
{
    string? image;

    public event PropertyChangedEventHandler? PropertyChanged;

    public string Id => id;

    public string Title { get; private set => Set(ref field, value); } = "";

    public string Description { get; private set => Set(ref field, value); } = "";

    public string Time { get; private set => Set(ref field, value); } = "";

    public MessageStatus Status { get; private set => Set(ref field, value); }

    public ChatMarks Marks { get; private set => Set(ref field, value); } = new(0, false, false, false, false);

    public ImageSource? Picture { get; private set => Set(ref field, value); }

    /// <summary>A dot at the picture, or nothing.</summary>
    public object? Online { get; private set => Set(ref field, value); }

    internal void Show(Session session, Chat chat, bool isOpen)
    {
        var store = session.Store;
        var message = store.Messages(chat.Id) is { Count: > 0 } list ? list[^1] : null;
        var unread = store.UnreadOf(chat);
        Title = chat.Title;
        Description = Describe(store, chat, message, isOpen);
        Time = message is null ? "" : Format.Time(message.Time, store.Now);
        Status = message is { IsMine: true } ? message.Status : MessageStatus.None;
        Marks = new(unread.Count, unread.HasMention, chat.Muted, chat.MarkedUnread, chat.Pinned);
        Online = Parts.IsOnline(chat) ? true : null;
        if (image == chat.Image) return;
        image = chat.Image;
        Picture = session.Files.Picture(image, 128);
    }

    static string Describe(Store store, Chat chat, Message? message, bool isOpen)
    {
        if (store.TypingIn(chat.Id) is { Count: > 0 } typing)
        {
            return chat.Kind == ChatKind.Group ? $"{string.Join(", ", typing.Select(People.FirstName))}: typing…" : "typing…";
        }
        if (chat.Draft.Length > 0 && !isOpen) return $"Draft: {Format.PlainText(chat.Draft)}";
        return message is null ? "No messages" : Format.SummaryInChat(chat, message);
    }

    void Set<T>(ref T field, T value, [CallerMemberName] string name = "")
    {
        if (EqualityComparer<T>.Default.Equals(field, value)) return;
        field = value;
        PropertyChanged?.Invoke(this, new(name));
    }

    /// <summary>The status of the last message, before the time.</summary>
    public static object? StatusIcon(MessageStatus status) => status switch
    {
        MessageStatus.Sending => Icons.Create(Icons.Sending, "Sending", 12),
        MessageStatus.Sent => Icons.Create(Icons.Sent, "Sent", 12),
        MessageStatus.Read => Icons.Create(Icons.Read, "Read", 12),
        MessageStatus.Failed => Icons.Create(Icons.Error, "Not sent", 12),
        _ => null,
    };

    public static object? MarkIcons(ChatMarks marks)
    {
        var panel = new StackPanel { Orientation = Orientation.Horizontal, Gap = CfGap.Xs };
        var names = new List<string>();
        if (marks.HasMention)
        {
            panel.Children.Add(new TextBlock { Text = "@", Tone = CfTone.Accent });
            names.Add("mentions you");
        }
        if (marks.IsMuted)
        {
            panel.Children.Add(Icons.Create(Icons.BellOff, size: 14));
            names.Add("muted");
        }
        if (marks.Unread > 0 || marks.IsMarkedUnread)
        {
            panel.Children.Add(new CfBadge
            {
                Content = marks.Unread > 0 ? $"{marks.Unread}" : "•",
                Variant = CfBadgeVariant.Solid,
                Tone = marks.IsMuted ? CfTone.Default : CfTone.Accent,
                Size = CfSize.Sm,
            });
            names.Add(marks.Unread switch { 0 => "marked as unread", 1 => "1 new message", var count => $"{count} new messages" });
        }
        else if (marks.IsPinned)
        {
            panel.Children.Add(Icons.Create(Icons.Pin, size: 14));
            names.Add("pinned");
        }
        if (names.Count == 0) return null;
        AutomationProperties.SetName(panel, string.Join(", ", names));
        foreach (var child in panel.Children) AutomationProperties.SetAccessibilityView(child, AccessibilityView.Raw);
        return panel;
    }
}
