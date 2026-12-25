using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>The menu of a message, and what its commands do.</summary>
/// <param name="session">The state.</param>
/// <param name="chatId">The chat.</param>
/// <param name="edit">Puts the text into the composer.</param>
/// <param name="select">Starts the selection of messages.</param>
sealed class MessageMenu(Session session, string chatId, Action<string> edit, Action<string> select)
{
    Store Store => session.Store;

    public MenuFlyout? Create(string id)
    {
        if (Store.Chat(chatId) is not { } chat || Store.Message(chatId, id) is not { } message) return null;
        var menu = new MenuFlyout();
        void Add(bool isShown, string text, string glyph, Action run)
        {
            if (isShown) menu.Items.Add(Parts.MenuItem(text, glyph, run));
        }

        var isPinned = chat.PinnedMessages.Contains(id);
        Add(message.Status == MessageStatus.Failed, "Send again", Icons.Retry, () => Store.Retry(chatId, id));
        Add(chat.CanWrite, "Reply", Icons.Reply, () => Store.Update(chatId, own => own with { ReplyTo = id }));
        menu.Items.Add(React(message));
        Add(true, "Copy", Icons.Copy, () => Copy(new[] { message }));
        Add(true, "Copy link", Icons.Link, () => session.Copy(Navigator.Address(chatId, id)));
        Add(message.CanEdit, "Edit", Icons.Edit, () => edit(id));
        Add(chat.CanWrite, isPinned ? "Unpin" : "Pin", isPinned ? Icons.Unpin : Icons.Pin, () => Store.TogglePin(chatId, id));
        Add(true, "Forward", Icons.Forward, async () => await Dialogs.Forward(session, chatId, new[] { id }));
        Add(true, "Select", Icons.Select, () => select(id));
        menu.Items.Add(new MenuFlyoutSeparator());
        menu.Items.Add(Parts.DeleteItem(() => Delete(new[] { id })));
        return menu;
    }

    MenuFlyoutSubItem React(Message message)
    {
        var menu = new MenuFlyoutSubItem { Text = "React", Icon = new FontIcon { Glyph = Icons.Smile } };
        foreach (var emoji in EmojiList.Quick)
        {
            var item = new ToggleMenuFlyoutItem
            {
                Text = $"{emoji}  {EmojiList.Label(emoji)}",
                IsChecked = message.Reactions.Any(reaction => reaction.Emoji == emoji && reaction.People.Contains(People.Me)),
            };
            item.Click += (_, _) => Store.ToggleReaction(chatId, message.Id, emoji);
            menu.Items.Add(item);
        }
        menu.Items.Add(Parts.MenuItem("More…", "", async () =>
        {
            if (await Dialogs.ChooseEmoji(session) is { } emoji) Store.ToggleReaction(chatId, message.Id, emoji);
        }));
        return menu;
    }

    public void Copy(IEnumerable<Message> messages) =>
        session.Copy(string.Join("\n\n", messages.Select(message => message.Text.Length > 0 ? Format.PlainText(message.Text) : Format.Summary(message))));

    public void Delete(IReadOnlyList<string> ids) =>
        session.ShowUndo(ids.Count == 1 ? "Message deleted" : $"{Format.Messages(ids.Count)} deleted", Store.Delete(chatId, ids));
}
