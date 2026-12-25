using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The newest messages of the server.</summary>
sealed partial class NotificationsFlyout : Flyout
{
    const int count = 6;

    readonly Session session;
    readonly LoadView list = new();
    readonly Button read;

    public NotificationsFlyout(Session session)
    {
        this.session = session;
        read = Parts.Button("Mark all as read", () => _ = session.Store.MarkNotificationsRead(), CfVariant.Ghost, CfSize.Sm);
        Content = new StackPanel
        {
            Width = 320,
            Gap = CfGap.Md,
            Children = { new CfInline { Justify = CfJustify.Between, Align = CfAlign.Center, Children = { Parts.Heading("Notifications"), read } }, list },
        };
    }

    public void Update()
    {
        var store = session.Store;
        Notification[] items = [.. store.VisibleNotifications.Take(count)];
        read.IsEnabled = store.VisibleNotifications.Any(notification => !notification.IsRead);
        list.Show(
            "notifications",
            [store.Notifications],
            () => string.Join(' ', items.Select(item => $"{item.Id} {item.IsRead}")),
            () => items.Length == 0 ? new CfEmptyState { Title = "No notifications" } : List(items));
    }

    ListView List(Notification[] items)
    {
        var view = new ListView { IsItemClickEnabled = true, SelectionMode = ListViewSelectionMode.None };
        Cf.SetListVariant(view, CfListVariant.Divided);
        AutomationProperties.SetName(view, "Notifications");
        foreach (var item in items)
        {
            view.Items.Add(new CfListItem
            {
                Label = item.Title,
                Description = $"{CfFormat.RelativeTime(item.CreatedAt, session.Store.Now, Format.Culture)}{(item.IsRead ? "" : ", unread")}",
                Tag = item.Address,
            });
        }
        view.ItemClick += (_, args) =>
        {
            Hide();
            session.Navigator.Go((string)((FrameworkElement)args.ClickedItem).Tag);
        };
        return view;
    }
}
