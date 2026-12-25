using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>The search and the chats in their folders.</summary>
sealed partial class ChatListView : UserControl
{
    readonly Session session;
    IReadOnlyList<Folder> folders = [];
    string? open;

    public ChatListView(Session session)
    {
        this.session = session;
        InitializeComponent();
        ShowFolders();
        Folders.SelectionChanged += (_, _) => UpdateFolder();
    }

    public void FocusSearch() => Search.Focus(FocusState.Keyboard);

    /// <summary>After the user closed a chat in a small window.</summary>
    public void FocusOpen() => (Folders.SelectedTab?.Content as ChatFolder)?.FocusFirst();

    /// <summary>Shows the new state. The open chat is selected.</summary>
    public void Update(string? chat)
    {
        open = chat;
        if (!folders.Select(folder => (folder.Id, folder.Name)).SequenceEqual(session.Store.Folders.Select(folder => (folder.Id, folder.Name)))) ShowFolders();
        UpdateFolder();
        if (Results.Content is SearchView view) view.Update();
    }

    void UpdateFolder() => (Folders.SelectedTab?.Content as ChatFolder)?.Update(open);

    void ShowFolders()
    {
        var store = session.Store;
        folders = store.Folders;
        var selected = Folders.SelectedTab?.Tag as string;
        Folders.Items.Clear();
        Add("all", "All", (chat, _) => !chat.Archived);
        Add("unread", "Unread", (chat, isOpen) => !chat.Archived && (isOpen || store.IsUnread(chat)));
        foreach (var (id, name, _) in folders)
        {
            Add(id, name, (chat, _) => !chat.Archived && store.Folders.FirstOrDefault(folder => folder.Id == id)?.Chats.Contains(chat.Id) == true);
        }
        Add("archive", "Archive", (chat, _) => chat.Archived);
        // A person can delete the folder that is open.
        Folders.SelectedIndex = Math.Max(0, Folders.Items.OfType<CfTab>().ToList().FindIndex(tab => tab.Tag as string == selected));

        void Add(string id, string name, Func<Chat, bool, bool> filter) =>
            Folders.Items.Add(new CfTab { Header = name, Tag = id, Content = new ChatFolder(session, $"{name} chats", filter) });
    }

    void ShowResults(AutoSuggestBox sender, AutoSuggestBoxTextChangedEventArgs args)
    {
        var query = Search.Text.Trim();
        if (query.Length == 0) Results.Content = null;
        else if (Results.Content is SearchView view) view.Find(query);
        else Results.Content = new SearchView(session, query);
        (Folders.Visibility, Results.Visibility) = query.Length == 0 ? (Visibility.Visible, Visibility.Collapsed) : (Visibility.Collapsed, Visibility.Visible);
    }

    void GoToResults(AutoSuggestBox sender, AutoSuggestBoxQuerySubmittedEventArgs args) => (Results.Content as SearchView)?.FocusFirst();

    async void NewChat(object sender, RoutedEventArgs args)
    {
        if (await Dialogs.ChoosePerson(session, "New chat") is { } person) session.Navigator.Open(session.Store.ChatWith(person.Id));
    }

    async void NewGroup(object sender, RoutedEventArgs args) => await Dialogs.CreateGroup(session);

    async void OpenSettings(object sender, RoutedEventArgs args) => await Dialogs.OpenSettings(session);
}
