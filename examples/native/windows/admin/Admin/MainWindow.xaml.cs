using System.Runtime.InteropServices;
using Cofob.DesignSystem;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.Admin.UI;

/// <summary>The title bar, the list of the pages, and the open page.</summary>
sealed partial class MainWindow : Window
{
    const double wideSearch = 860;

    readonly Session session;
    readonly NotificationsFlyout notifications;
    PageView? page;
    string pagePath = "";
    bool isQueued, isOpen = true;

    public MainWindow(Session session)
    {
        this.session = session;
        InitializeComponent();
        session.Root = Root;
        Toasts.Toasts = session.Toasts;
        Bell.Flyout = notifications = new(session);
        Person.Flyout = AccountMenu.Create(session);
        ExtendsContentIntoTitleBar = true;
        AppWindow.TitleBar.PreferredHeightOption = TitleBarHeightOption.Tall;
        SetTitleBar(Bar);
        AppWindow.Closing += AskBeforeClosing;
        Closed += (_, _) =>
        {
            isOpen = false;
            page?.Close();
        };
        session.Navigator.Changed += ShowPage;
        session.Store.Changed += Queue;
        session.Store.Notifications.LoadOnce();
        ApplySettings();
        ShowPage();
    }

    /// <summary>The size of a pixel of the design on the screen.</summary>
    public double Scale => GetDpiForWindow(WinRT.Interop.WindowNative.GetWindowHandle(this)) / 96.0;

    [LibraryImport("user32.dll")]
    private static partial uint GetDpiForWindow(nint window);

    Store Store => session.Store;

    Navigator Navigator => session.Navigator;

    // ---- The page ----

    void ShowPage()
    {
        var path = PathOf(Navigator.Location);
        if (page is null || path != pagePath)
        {
            var hasFocus = page is not null && FocusKeeper.NameIn(page) is not null;
            page?.Close();
            pagePath = path;
            Navigation.Content = page = Create(path);
            Update();
            // The element with the focus went with the last page.
            if (hasFocus) FocusKeeper.Return(page, "");
        }
        else Update();
    }

    /// <summary>The tabs of a service are one page.</summary>
    static string PathOf(Location location) => location.Segments is ["services", var id, ..] ? $"/services/{id}" : location.Path;

    PageView Create(string path) => path.Split('/', StringSplitOptions.RemoveEmptyEntries) switch
    {
        [] => new OverviewPage(session),
        ["services"] => new ServicesPage(session),
        ["services", var id] => new ServicePage(session, id),
        ["backups"] => new BackupsPage(session),
        ["members"] => new MembersPage(session),
        ["members", "access"] => new AccessPage(session),
        ["account"] => new AccountPage(session),
        _ => new UnknownPage(session),
    };

    // ---- The state ----

    /// <summary>One action can change several parts of the state. The window shows them together.</summary>
    void Queue()
    {
        if (isQueued) return;
        isQueued = DispatcherQueue.TryEnqueue(() =>
        {
            isQueued = false;
            if (!isOpen) return;
            ApplySettings();
            Update();
        });
    }

    void ApplySettings()
    {
        var (theme, settings) = (CfTheme.Current, Store.Settings);
        theme.ColorMode = Enum.Parse<CfColorMode>($"{settings.Theme}");
        theme.Density = Enum.Parse<CfDensity>($"{settings.Density}");
        Format.Use(settings);
        Failing.IsOpen = settings.IsFailing;
    }

    void Update()
    {
        Store.Services.LoadOnce();
        Store.Backups.LoadOnce();
        Store.Members.LoadOnce();
        page!.Update();
        Title = $"{page.Title} · Berth";
        Bar.IsBackButtonEnabled = Navigator.CanGoBack;
        ShowCount(ServiceCount, Store.Services);
        ShowCount(BackupCount, Store.Backups);
        ShowCount(MemberCount, Store.Members);
        ShowFailed();
        Select();
        Picture.DisplayName = Store.Me?.Name ?? "";
        var unread = Store.VisibleNotifications.Count(notification => !notification.IsRead);
        Bell.Badge = unread;
        Bell.BadgeLabel = $"{unread} unread";
        notifications.Update();
    }

    static void ShowCount<T>(InfoBadge badge, Collection<T> items) where T : class, IItem
    {
        badge.Value = items.Items.Count;
        badge.Visibility = items.HasData ? Visibility.Visible : Visibility.Collapsed;
    }

    void ShowFailed()
    {
        string[] failed = [.. Store.Services.Items.Where(service => service.Status == ServiceStatus.Failed).Select(service => service.Id).Order(StringComparer.Ordinal)];
        if (failed.SequenceEqual(Failed.MenuItems.Cast<NavigationViewItem>().Select(item => (string)item.Content))) return;
        Failed.MenuItems.Clear();
        foreach (var id in failed) Failed.MenuItems.Add(new NavigationViewItem { Content = id, Tag = $"/services/{id}" });
        Failed.Visibility = failed.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <summary>Selects the page in the list. A service that did not fail belongs to Services.</summary>
    void Select()
    {
        var items = Navigation.MenuItems.Concat(Failed.MenuItems).OfType<NavigationViewItem>().ToArray();
        var next = Find(pagePath) ?? (pagePath.StartsWith("/services/", StringComparison.Ordinal) ? Find("/services") : null);
        if (!ReferenceEquals(Navigation.SelectedItem, next)) Navigation.SelectedItem = next;

        NavigationViewItem? Find(string path) => items.FirstOrDefault(item => item.Tag as string == path);
    }

    // ---- Moves ----

    void OnItemInvoked(NavigationView sender, NavigationViewItemInvokedEventArgs args)
    {
        if (args.InvokedItemContainer?.Tag is not string path) return;
        Navigator.Go(path);
        // A page with changes asks first. Until the answer, the list shows the open page.
        DispatcherQueue.TryEnqueue(Select);
    }

    void OnBack(TitleBar sender, object args) => Navigator.GoBack();

    void OnPaneToggle(TitleBar sender, object args) => Navigation.IsPaneOpen = !Navigation.IsPaneOpen;

    void OnDisplayModeChanged(NavigationView sender, NavigationViewDisplayModeChangedEventArgs args) =>
        Bar.IsPaneToggleButtonVisible = args.DisplayMode != NavigationViewDisplayMode.Expanded;

    void OnSizeChanged(object sender, SizeChangedEventArgs args)
    {
        var isWide = args.NewSize.Width >= wideSearch;
        Search.Visibility = isWide ? Visibility.Visible : Visibility.Collapsed;
        SearchIcon.Visibility = isWide ? Visibility.Collapsed : Visibility.Visible;
    }

    void OpenPalette(object sender, RoutedEventArgs args) => _ = CommandPalette.Open(session);

    void TurnOffFailures(object sender, RoutedEventArgs args) => Store.Change(settings => settings with { IsFailing = false });

    /// <summary>The shortcuts of the window. ShortcutsDialog has the list for the person.</summary>
    void OnKey(KeyboardAccelerator sender, KeyboardAcceleratorInvokedEventArgs args)
    {
        // A dialog has the keyboard.
        if (args.Handled = session.HasDialog) return;
        args.Handled = true;
        switch (sender.Key)
        {
            case VirtualKey.K: _ = CommandPalette.Open(session); break;
            case VirtualKey.F: args.Handled = page!.FocusSearch(); break;
            case VirtualKey.F1: ShortcutsDialog.Open(session); break;
            case VirtualKey.F5: page!.Reload(); break;
            case VirtualKey.Left: Navigator.GoBack(); break;
            case VirtualKey.Right: Navigator.GoForward(); break;
            default: Navigator.Go(ShortcutsDialog.Pages[sender.Key - VirtualKey.Number1].Path); break;
        }
    }

    async void AskBeforeClosing(AppWindow sender, AppWindowClosingEventArgs args)
    {
        if (Navigator.Guard is null) return;
        args.Cancel = true;
        if (await Navigator.CanLeave()) Close();
    }
}
