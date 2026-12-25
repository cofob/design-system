using System.Runtime.InteropServices;
using Cofob.DesignSystem;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;

namespace Cofob.Messenger.UI;

/// <summary>
/// The list of the chats, the open chat, and the information about it. A small window shows one of them, a wide one all three.
/// </summary>
sealed partial class MainWindow : Window
{
    const double twoColumns = 720, threeColumns = 1200;

    readonly Session session;
    readonly ChatListView list;
    readonly CfSplitterPane listPane = new() { Label = "Width of the list", MinSize = new(256), MaxSize = new(512), DefaultSize = new(384) };
    readonly CfSplitterPane chatPane = new() { MinSize = new(320) };
    readonly CfSplitterPane infoPane = new() { Label = "Width of the information", MinSize = new(256), MaxSize = new(512), DefaultSize = new(352) };
    readonly CfPane informationPane;
    ConversationView? conversation;
    InfoView? information;
    CfDrawer? drawer;
    CfLength listSize = new(384);
    int columns;
    bool hasInformation = true, isActive;

    public MainWindow(Store store, Simulation simulation, string? chat)
    {
        InitializeComponent();
        session = new(Root, store, simulation);
        list = new(session);
        listPane.Content = list;
        informationPane = new() { Title = "Information", Actions = Parts.IconButton(Icons.Close, "Close information", ToggleInformation) };
        infoPane.Content = informationPane;
        Toasts.Toasts = session.Toasts;
        if (store.Storage.ReadError is { } error)
        {
            session.Toasts.Show(new CfToast { Title = "Could not read the saved messages", Description = error, Tone = CfTone.Danger, Duration = TimeSpan.Zero });
        }
        ExtendsContentIntoTitleBar = true;
        AppWindow.TitleBar.PreferredHeightOption = TitleBarHeightOption.Standard;
        SetTitleBar(Bar);
        if (chat is not null) session.Navigator.Open(chat);
        session.Navigator.Changed += () => ShowRoute(true);
        store.Changed += Update;
        simulation.Received += Notify;
    }

    /// <summary>The size of a pixel of the design on the screen.</summary>
    public double Scale => GetDpiForWindow(WinRT.Interop.WindowNative.GetWindowHandle(this)) / 96.0;

    [LibraryImport("user32.dll")]
    private static partial uint GetDpiForWindow(nint window);

    Store Store => session.Store;

    Navigator Navigator => session.Navigator;

    string? Open => Navigator.Route.Chat is { } chat && Store.Chat(chat) is not null ? chat : null;

    public void OpenChat(string chat)
    {
        if (Store.Chat(chat) is not null) Navigator.Open(chat);
    }

    // ---- The columns ----

    void OnLoaded(object sender, RoutedEventArgs args) => conversation?.FocusField();

    void OnSizeChanged(object sender, SizeChangedEventArgs args)
    {
        var next = args.NewSize.Width >= threeColumns ? 3 : args.NewSize.Width >= twoColumns ? 2 : 1;
        if (next == columns) return;
        columns = next;
        // A window with columns always shows a chat.
        if (columns > 1 && Navigator.Route.Chat is null && Store.Chat(Store.LastChat) is not null) Navigator.Open(Store.LastChat);
        else ShowRoute(false);
    }

    void ShowRoute(bool isMove)
    {
        if (columns == 0) return;
        var chat = Open;
        if (conversation?.ChatId != chat)
        {
            conversation?.Close();
            drawer?.Hide();
            conversation = chat is null ? null : new(session, chat, ToggleInformation);
            information = null;
            chatPane.Content = (object?)conversation ?? new CfEmptyState { Title = "No chat is open" };
        }
        ShowColumns();
        if (chat is not null) Store.OpenedChat(chat);
        if (Navigator.Route.Message is { } message && isMove) conversation?.Show(message);
        else if (isMove && conversation is not null) Root.DispatcherQueue.TryEnqueue(() => conversation?.FocusField());
        else if (isMove && columns == 1) Root.DispatcherQueue.TryEnqueue(list.FocusOpen);
        Update();
    }

    void ShowColumns()
    {
        var hasColumns = columns > 1;
        // The only pane fills the window.
        if (!hasColumns && listPane.Size.IsSet) listSize = listPane.Size;
        listPane.MaxSize = hasColumns ? new(512) : default;
        if (hasColumns != listPane.Size.IsSet) listPane.Size = hasColumns ? listSize : default;
        var showsInformation = columns == 3 && hasInformation && Open is not null;
        if (showsInformation) informationPane.Content = information ??= new(session, Open!);
        CfSplitterPane[] panes = !hasColumns ? [Open is null ? listPane : chatPane] : showsInformation ? [listPane, chatPane, infoPane] : [listPane, chatPane];
        // A pane that stays keeps its focus.
        foreach (var old in Columns.Panes.Except(panes).ToArray()) Columns.Panes.Remove(old);
        for (var index = 0; index < panes.Length; index++) if (index >= Columns.Panes.Count || Columns.Panes[index] != panes[index]) Columns.Panes.Insert(index, panes[index]);
    }

    /// <summary>The information is a column, or a drawer if there is no space for it.</summary>
    async void ToggleInformation()
    {
        if (columns == 3)
        {
            hasInformation = !hasInformation;
            ShowColumns();
            return;
        }
        if (Open is not { } chat || drawer is not null) return;
        var view = new InfoView(session, chat);
        void Follow() => view.Update();
        Store.Changed += Follow;
        drawer = new() { Title = "Information", Content = view };
        await session.Show(drawer);
        drawer = null;
        Store.Changed -= Follow;
    }

    // ---- The state ----

    void Update()
    {
        if (columns == 0) return;
        if (Navigator.Route.Chat is not null && Open is null)
        {
            // The user deleted the open chat.
            Navigator.Close();
            return;
        }
        if (isActive && Open is { } chat) Store.MarkRead(chat);
        list.Update(columns > 1 ? Open : null);
        conversation?.Update();
        information?.Update();
        Title = Store.UnreadCount is > 0 and var count ? $"({count}) Messenger" : "Messenger";
        Bar.IsBackButtonEnabled = columns == 1 ? Open is not null : Navigator.CanGoBack;
        var (theme, settings) = (CfTheme.Current, Store.Settings);
        theme.ColorMode = Enum.Parse<CfColorMode>($"{settings.Theme}");
        theme.Density = Enum.Parse<CfDensity>($"{settings.Density}");
        CfAnimatedStickers.IsEnabled = settings.AnimatedStickers;
    }

    void Notify(Chat chat, Message message)
    {
        if (!isActive && Store.Settings.Notify && !chat.Muted) Notifications.Show(chat.Id, chat.Title, Format.SummaryInChat(chat, message));
    }

    void OnActivated(object sender, WindowActivatedEventArgs args)
    {
        isActive = args.WindowActivationState != WindowActivationState.Deactivated;
        if (isActive) Update();
    }

    void OnClosed(object sender, WindowEventArgs args)
    {
        conversation?.Close();
        Store.Save();
        Notifications.Unregister();
    }

    // ---- Moves ----

    void OnBack(TitleBar sender, object args) => GoBack();

    void GoBack()
    {
        if (columns == 1) Navigator.Close();
        else Navigator.GoBack();
    }

    void GoBack(KeyboardAccelerator sender, KeyboardAcceleratorInvokedEventArgs args)
    {
        args.Handled = Bar.IsBackButtonEnabled;
        if (args.Handled) GoBack();
    }

    void GoToSearch(KeyboardAccelerator sender, KeyboardAcceleratorInvokedEventArgs args)
    {
        args.Handled = true;
        if (columns == 1 && Open is not null) Navigator.Close();
        Root.DispatcherQueue.TryEnqueue(list.FocusSearch);
    }

    void GoToNextChat(KeyboardAccelerator sender, KeyboardAcceleratorInvokedEventArgs args) => args.Handled = GoToChat(1);

    void GoToPreviousChat(KeyboardAccelerator sender, KeyboardAcceleratorInvokedEventArgs args) => args.Handled = GoToChat(-1);

    bool GoToChat(int step)
    {
        var chats = Store.SortedChats.Where(chat => !chat.Archived && (!Store.IsEmpty(chat) || chat.Id == Open)).ToList();
        var index = chats.FindIndex(chat => chat.Id == Open) + step;
        if (index < 0 || index >= chats.Count) return false;
        Navigator.Open(chats[index].Id);
        return true;
    }
}
