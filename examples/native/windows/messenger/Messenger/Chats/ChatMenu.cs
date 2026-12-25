using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>The menu of a chat in the list and in the bar of the conversation.</summary>
static class ChatMenu
{
    public static MenuFlyout Create(Session session, string id)
    {
        var store = session.Store;
        var chat = store.Chat(id)!;
        var menu = new MenuFlyout
        {
            Items =
            {
                Parts.MenuItem(chat.Pinned ? "Unpin" : "Pin", chat.Pinned ? Icons.Unpin : Icons.Pin, () => store.Update(id, own => own with { Pinned = !own.Pinned })),
                store.IsUnread(chat)
                    ? Parts.MenuItem("Mark as read", Icons.MailOpen, () => store.MarkRead(id))
                    : Parts.MenuItem("Mark as unread", Icons.Mail, () => store.Update(id, own => own with { MarkedUnread = true })),
                Parts.MenuItem(chat.Muted ? "Unmute" : "Mute", chat.Muted ? Icons.Bell : Icons.BellOff, () => store.Update(id, own => own with { Muted = !own.Muted })),
                Parts.MenuItem(chat.Archived ? "Move out of archive" : "Archive", Icons.Archive, () => Archive(session, chat)),
            },
        };
        if (store.Folders.Count > 0)
        {
            var folders = new MenuFlyoutSubItem { Text = "Folders", Icon = new FontIcon { Glyph = Icons.Folder } };
            foreach (var folder in store.Folders)
            {
                var item = new ToggleMenuFlyoutItem { Text = folder.Name, IsChecked = folder.Chats.Contains(id) };
                item.Click += (_, _) => store.ToggleFolder(folder.Id, id);
                folders.Items.Add(item);
            }
            menu.Items.Add(folders);
        }
        if (chat.Kind != ChatKind.Saved)
        {
            menu.Items.Add(new MenuFlyoutSeparator());
            menu.Items.Add(Parts.DeleteItem(() => session.ShowUndo($"{chat.Title} deleted", store.DeleteChat(id))));
        }
        return menu;
    }

    static void Archive(Session session, Chat chat)
    {
        session.Store.Update(chat.Id, own => own with { Archived = !chat.Archived, Pinned = false });
        session.ShowUndo(chat.Archived ? "Moved out of archive" : "Archived",
            () => session.Store.Update(chat.Id, own => own with { Archived = chat.Archived, Pinned = chat.Pinned }));
    }
}
