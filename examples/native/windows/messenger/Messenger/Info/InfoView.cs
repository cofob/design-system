using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>What is known about a chat: the person or the members, and the shared photos, files, and links.</summary>
sealed partial class InfoView : ContentControl
{
    readonly Session session;
    readonly string chatId;
    readonly TextBlock description = new() { Tone = CfTone.Muted, Size = CfSize.Sm, HorizontalAlignment = HorizontalAlignment.Center };
    readonly ToggleSwitch notifications = new() { Header = "Notifications" };
    readonly ContentControl members = Host();
    readonly ContentControl shared = Host();
    IReadOnlyList<Member>? shownMembers;
    object[] shownMedia = [];

    public InfoView(Session session, string chatId)
    {
        (this.session, this.chatId) = (session, chatId);
        IsTabStop = false;
        HorizontalContentAlignment = HorizontalAlignment.Stretch;
        var chat = session.Store.Chat(chatId)!;
        var avatar = Parts.Avatar(chat, session.Files, CfSize.Lg);
        var title = Parts.Heading(chat.Title, 3, CfHeadingSize.Md);
        avatar.HorizontalAlignment = title.HorizontalAlignment = HorizontalAlignment.Center;
        title.TextAlignment = TextAlignment.Center;
        var panel = new StackPanel { Gap = CfGap.Md, Children = { new StackPanel { Gap = CfGap.Xs, Children = { avatar, title, description } } } };
        if (chat.About.Length > 0) panel.Children.Add(new CfDescriptionList { Children = { new CfDescription { Term = "About", Content = chat.About } } });
        if (chat.Kind == ChatKind.Person && People.Find(chat.Members[0].Id) is { } person) panel.Children.Add(Details(person));
        if (chat.Kind != ChatKind.Saved) panel.Children.Add(notifications);
        if (chat.Kind == ChatKind.Group) panel.Children.Add(members);
        panel.Children.Add(shared);
        Content = panel;
        notifications.IsOn = !chat.Muted;
        notifications.Toggled += (_, _) => session.Store.Update(chatId, own => own.Muted == !notifications.IsOn ? own : own with { Muted = !notifications.IsOn });
        Update();
    }

    static ContentControl Host() => new() { IsTabStop = false, HorizontalContentAlignment = HorizontalAlignment.Stretch };

    static CfDescriptionList Details(Person person)
    {
        var list = new CfDescriptionList
        {
            Children =
            {
                new CfDescription { Term = "Phone", Content = person.Phone },
                new CfDescription { Term = "Username", Content = $"@{person.Username}" },
            },
        };
        if (person.About.Length > 0) list.Children.Add(new CfDescription { Term = "About", Content = person.About });
        return list;
    }

    public void Update()
    {
        var store = session.Store;
        if (store.Chat(chatId) is not { } chat) return;
        description.Text = Format.Description(chat, store.TypingIn(chatId), store.Now);
        notifications.IsOn = !chat.Muted;
        if (!ReferenceEquals(shownMembers, chat.Members))
        {
            shownMembers = chat.Members;
            members.Content = Members(chat);
        }
        var newest = store.Messages(chatId).Reverse().ToArray();
        Photo[] photos = [.. newest.SelectMany(message => message.Photos)];
        FileItem[] files = [.. newest.SelectMany(message => message.Files)];
        Link[] links = [.. newest.Select(message => message.Link).OfType<Link>()];
        object[] media = [.. photos, .. files, .. links];
        if (media.SequenceEqual(shownMedia)) return;
        shownMedia = media;
        shared.Content = Shared(photos, files, links);
    }

    StackPanel Members(Chat chat)
    {
        var list = new ListView { IsItemClickEnabled = true };
        Cf.SetListVariant(list, CfListVariant.Plain);
        AutomationProperties.SetName(list, "Members");
        list.Items.Add(new CfListItem { Label = "You", Leading = Parts.Avatar(People.User) });
        foreach (var (id, role) in chat.Members)
        {
            if (People.Find(id) is not { } person) continue;
            list.Items.Add(new CfListItem
            {
                Label = person.Name,
                Leading = Parts.Avatar(person),
                Tag = id,
                Trailing = role == Role.Member
                    ? Parts.IconButton(Icons.Remove, $"Remove {person.Name}", () => session.Store.RemoveMember(chatId, id))
                    : new CfBadge { Content = $"{role}", Size = CfSize.Sm },
            });
        }
        list.ItemClick += (_, args) => session.Navigator.Open(session.Store.ChatWith((args.ClickedItem as FrameworkElement)?.Tag as string ?? People.Me));
        return new StackPanel
        {
            Gap = CfGap.Xs,
            Children =
            {
                new CfInline
                {
                    Justify = CfJustify.Between,
                    Align = CfAlign.Center,
                    Children = { Parts.Heading(Format.Members(chat)), Parts.IconButton(Icons.AddPerson, "Add members", async () => await Dialogs.AddMembers(session, chatId)) },
                },
                list,
            },
        };
    }

    /// <summary>Only the kinds that exist have a tab.</summary>
    FrameworkElement? Shared(Photo[] photos, FileItem[] files, Link[] links)
    {
        var parts = new List<(string Title, FrameworkElement Content)>();
        if (photos.Length > 0) parts.Add(("Photos", MessageView.PhotoTiles(session, photos)));
        if (files.Length > 0) parts.Add(("Files", MessageView.Attachments(session, files)));
        if (links.Length > 0)
        {
            var list = new StackPanel { Gap = CfGap.Sm };
            foreach (var link in links) list.Children.Add(MessageView.LinkCard(session, link));
            parts.Add(("Links", list));
        }
        if (parts.Count == 0) return null;
        if (parts is [var (title, content)]) return new StackPanel { Gap = CfGap.Sm, Children = { Parts.Heading(title), content } };
        var tabs = new CfTabs();
        AutomationProperties.SetName(tabs, "Shared");
        foreach (var part in parts) tabs.Items.Add(new CfTab { Header = part.Title, Content = part.Content });
        return tabs;
    }
}
