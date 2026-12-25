using System.Collections.ObjectModel;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace Cofob.Messenger.UI;

/// <summary>The chats of one tab.</summary>
sealed partial class ChatFolder : UserControl
{
    readonly Session session;
    readonly Func<Chat, bool, bool> filter;
    readonly ObservableCollection<ChatRow> rows = [];
    string? open;

    /// <param name="session">The state.</param>
    /// <param name="name">The name for assistive technology.</param>
    /// <param name="filter">Says if a chat belongs in this list. The second value says if it is open.</param>
    public ChatFolder(Session session, string name, Func<Chat, bool, bool> filter)
    {
        (this.session, this.filter) = (session, filter);
        InitializeComponent();
        AutomationProperties.SetName(List, name);
        List.ItemsSource = rows;
        // Only the visible folder follows the messages.
        Loaded += (_, _) => Update(open);
    }

    public void Update(string? chat)
    {
        open = chat;
        if (!IsLoaded) return;
        var store = session.Store;
        Chat[] chats = [.. store.SortedChats.Where(own => (!store.IsEmpty(own) || own.Id == chat) && filter(own, own.Id == chat))];
        for (var index = 0; index < chats.Length; index++)
        {
            var place = index;
            while (place < rows.Count && rows[place].Id != chats[index].Id) place++;
            if (place == rows.Count) rows.Insert(index, new(chats[index].Id));
            else if (place != index) rows.Move(place, index);
            rows[index].Show(session, chats[index], chats[index].Id == chat);
        }
        while (rows.Count > chats.Length) rows.RemoveAt(rows.Count - 1);
        Empty.Visibility = rows.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
        // A move in the list removes the selection.
        var selected = rows.FirstOrDefault(row => row.Id == chat);
        if (List.SelectedItem != selected) List.SelectedItem = selected;
    }

    public void FocusFirst()
    {
        if (rows.FirstOrDefault(row => row.Id == session.Store.LastChat) is { } row) (List.ContainerFromItem(row) as Control)?.Focus(FocusState.Programmatic);
    }

    void OpenChat(object sender, ItemClickEventArgs args) => session.Navigator.Open(((ChatRow)args.ClickedItem).Id);

    void OpenMenu(UIElement sender, ContextRequestedEventArgs args)
    {
        var element = args.OriginalSource as DependencyObject;
        while (element is not null and not ListViewItem) element = VisualTreeHelper.GetParent(element);
        if (element is not ListViewItem item || List.ItemFromContainer(item) is not ChatRow row) return;
        args.Handled = true;
        var place = args.TryGetPosition(item, out var point) ? new FlyoutShowOptions { Position = point } : new();
        ChatMenu.Create(session, row.Id).ShowAt(item, place);
    }
}
