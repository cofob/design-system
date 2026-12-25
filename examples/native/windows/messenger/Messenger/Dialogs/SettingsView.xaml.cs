using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

sealed partial class SettingsView : UserControl
{
    readonly Session session;

    /// <param name="session">The state.</param>
    /// <param name="delete">The person wants to delete all changes.</param>
    public SettingsView(Session session, Action delete)
    {
        this.session = session;
        InitializeComponent();
        var (store, settings) = (session.Store, session.Store.Settings);
        ThemeChoice.SelectedValue = $"{settings.Theme}";
        ThemeChoice.SelectionChanged += (_, _) => store.Change(own => own with { Theme = Enum.Parse<Theme>(ThemeChoice.SelectedValue!) });
        DensityChoice.SelectedValue = $"{settings.Density}";
        DensityChoice.SelectionChanged += (_, _) => store.Change(own => own with { Density = Enum.Parse<Density>(DensityChoice.SelectedValue!) });
        Notify.IsOn = settings.Notify && Notifications.IsAvailable;
        Notify.IsEnabled = Notifications.IsAvailable;
        if (!Notifications.IsAvailable) Notify.Description = "This version of the app cannot show notifications of Windows.";
        Notify.Toggled += (_, _) => store.Change(own => own with { Notify = Notify.IsOn });
        Activity.IsOn = settings.Activity;
        Activity.Toggled += (_, _) => store.Change(own => own with { Activity = Activity.IsOn });
        Delete.Click += (_, _) => delete();
        store.Save();
        MessageSize.Content = store.IsSaved ? CfFormat.Bytes(store.Storage.StateSize) : "Windows does not allow the app to save";
        FileSize.Content = CfFormat.Bytes(store.Storage.FilesSize);
        ShowFolders();
    }

    void ShowFolders()
    {
        Folders.Children.Clear();
        foreach (var (id, name, chats) in session.Store.Folders)
        {
            Folders.Children.Add(new CfDescription
            {
                Term = name,
                Detail = chats.Count == 1 ? "1 chat" : $"{chats.Count} chats",
                Content = Parts.IconButton(Icons.Delete, $"Delete the folder {name}", () =>
                {
                    session.Store.RemoveFolder(id);
                    ShowFolders();
                    FolderName.Focus(FocusState.Programmatic);
                }),
            });
        }
    }

    void AddFolder(object? sender, object args)
    {
        if (FolderName.Text.Trim() is not { Length: > 0 } name) return;
        session.Store.AddFolder(name);
        FolderName.Text = "";
        ShowFolders();
    }
}
