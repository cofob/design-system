using System.Collections.ObjectModel;
using System.Collections.Specialized;
using System.Diagnostics;
using System.Globalization;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>
/// The messages of a conversation. Only the rows near the visible part exist as elements, so a thread can have thousands. It stays
/// at the end while the person is there. Otherwise a button shows the number of new messages. Older messages at the start do not
/// move the visible part.
/// </summary>
public sealed partial class CfChatThread : Control
{
    /// <summary>The distance from the end that still counts as the end.</summary>
    const double EndTolerance = 16;

    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfChatThread), new(value, (target, _) => ((CfChatThread)target).Queue()));

    /// <summary>
    /// The messages: a list of <see cref="CfChatMessage"/>. A list with change notifications updates the thread. For x:Bind, give
    /// the property of the page the type IReadOnlyList, because the XAML compiler cannot use an ObservableCollection of records.
    /// </summary>
    public static readonly DependencyProperty MessagesProperty = DependencyProperty.Register(
        nameof(Messages), typeof(object), typeof(CfChatThread), new(null, (target, args) => ((CfChatThread)target).Follow(args.OldValue, args.NewValue)));

    /// <summary>The name of the conversation for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Conversation");

    /// <summary>The messages that show the name and the picture of the author.</summary>
    public static readonly DependencyProperty AuthorsProperty = Register(nameof(Authors), typeof(CfChatAuthors), CfChatAuthors.All);

    /// <summary>The key of the first new message. A line is over it, and the thread opens there.</summary>
    public static readonly DependencyProperty UnreadFromProperty = Register(nameof(UnreadFrom), typeof(string), null);

    /// <summary>The keys of the selected messages. Null shows no checkboxes.</summary>
    public static readonly DependencyProperty SelectedIdsProperty = Register(nameof(SelectedIds), typeof(object), null);

    /// <summary>The names of the people who write now.</summary>
    public static readonly DependencyProperty TypingProperty = Register(nameof(Typing), typeof(object), null);

    /// <summary>There are messages before the first one. <see cref="OlderRequested"/> asks for them.</summary>
    public static readonly DependencyProperty HasOlderProperty = Register(nameof(HasOlder), typeof(bool), false);

    /// <summary>There are messages after the last one. <see cref="NewerRequested"/> asks for them.</summary>
    public static readonly DependencyProperty HasNewerProperty = Register(nameof(HasNewer), typeof(bool), false);

    /// <summary>Fills its container, such as a CfPanel, without round corners.</summary>
    public static readonly DependencyProperty IsFullHeightProperty = Register(nameof(IsFullHeight), typeof(bool), false);

    readonly HashSet<string> unseen = [];
    ObservableCollection<CfChatEntry> entries = [];
    ListView? list;
    ScrollViewer? scroller;
    CfChatTyping? typing;
    EventHandler<CfChatMessage>? retry;
    int version, placing;
    double settledOffset;
    bool hasMenu, isQueued, isFollowQueued, isPaging, isJumping, isPlacing, isFull, hasAskedOlder, hasAskedNewer;
    bool isFollowing = true, isOpening = true;
    string? marked;
    DispatcherQueueTimer? timer;

    /// <summary>Creates the thread.</summary>
    public CfChatThread()
    {
        DefaultStyleKey = typeof(CfChatThread);
        Loaded += (_, _) => Queue();
        SizeChanged += (_, args) =>
        {
            // The pictures of the authors are smaller in a narrow thread.
            if (args.PreviousSize.Width == 0 || args.PreviousSize.Width <= 420 != args.NewSize.Width <= 420) QueueAll();
            FollowEnd();
        };
        RegisterPropertyChangedCallback(LanguageProperty, (_, _) => QueueAll());
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfChatMessage>? Messages { get => (IReadOnlyList<CfChatMessage>?)GetValue(MessagesProperty); set => SetValue(MessagesProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public CfChatAuthors Authors { get => (CfChatAuthors)GetValue(AuthorsProperty); set => SetValue(AuthorsProperty, value); }
    public string? UnreadFrom { get => (string?)GetValue(UnreadFromProperty); set => SetValue(UnreadFromProperty, value); }
    public IReadOnlyList<string>? SelectedIds { get => (IReadOnlyList<string>?)GetValue(SelectedIdsProperty); set => SetValue(SelectedIdsProperty, value); }
    public IReadOnlyList<string>? Typing { get => (IReadOnlyList<string>?)GetValue(TypingProperty); set => SetValue(TypingProperty, value); }
    public bool HasOlder { get => (bool)GetValue(HasOlderProperty); set => SetValue(HasOlderProperty, value); }
    public bool HasNewer { get => (bool)GetValue(HasNewerProperty); set => SetValue(HasNewerProperty, value); }
    public bool IsFullHeight { get => (bool)GetValue(IsFullHeightProperty); set => SetValue(IsFullHeightProperty, value); }
#pragma warning restore CS1591

    /// <summary>The texts.</summary>
    public CfChatLabels Labels { get; set => Set(ref field, value); } = new();

    /// <summary>The time zone of the times and the dates.</summary>
    public TimeZoneInfo TimeZone { get; set => Set(ref field, value); } = TimeZoneInfo.Local;

    /// <summary>Replaces the text of a date, for example with "Today". Null keeps the date.</summary>
    public Func<DateOnly, string?>? DateLabel { get; set => Set(ref field, value); }

    /// <summary>Makes the elements next to a message, such as a button that opens a menu.</summary>
    public Func<CfChatMessage, UIElement?>? Actions { get; set => Set(ref field, value); }

    /// <summary>
    /// Makes the menu of a message. It opens with the right mouse button, a long touch, the menu key, or Shift+F10. A button from
    /// <see cref="Actions"/> can show the same menu.
    /// </summary>
    public Func<CfChatMessage, FlyoutBase?>? MessageFlyout
    {
        get;
        set
        {
            field = value;
            FollowContextRequests();
        }
    }

    /// <summary>A person changed the selection.</summary>
    public event EventHandler<IReadOnlyList<string>>? SelectedIdsChanged;

    /// <summary>The person comes near the first message, and <see cref="HasOlder"/> is set. Add older messages at the start.</summary>
    public event EventHandler? OlderRequested;

    /// <summary>The person comes near the last message, and <see cref="HasNewer"/> is set. Add the next messages at the end.</summary>
    public event EventHandler? NewerRequested;

    /// <summary>The person goes to the end, and <see cref="HasNewer"/> is set. Show the last messages.</summary>
    public event EventHandler? JumpToEndRequested;

    /// <summary>The person sends a message with the status Failed again. Without a listener there is no button for it.</summary>
    public event EventHandler<CfChatMessage>? RetryRequested
    {
        add => Set(ref retry, retry + value);
        remove => Set(ref retry, retry - value);
    }

    internal bool CanRetry => retry is not null;

    internal bool IsNarrow => ActualWidth is > 0 and <= 420;

    internal ListView? List => list;

    internal int UnseenCount => unseen.Count;

    CultureInfo Culture => ReadLocalValue(LanguageProperty) is string { Length: > 0 } language ? CultureInfo.GetCultureInfo(language) : CultureInfo.CurrentUICulture;

    bool IsAtEnd => !HasNewer && scroller!.ScrollableHeight - scroller.VerticalOffset <= EndTolerance;

    ItemsStackPanel? Panel => list?.ItemsPanelRoot as ItemsStackPanel;

    void Set<T>(ref T field, T value)
    {
        field = value;
        QueueAll();
    }

    internal bool Shows(CfChatMessage message) => Authors == CfChatAuthors.All || Authors == CfChatAuthors.Others && !message.IsOwn;

    internal string TimeOf(CfChatMessage message) =>
        message.Timestamp ?? (message.Time is { } time ? TimeZoneInfo.ConvertTime(time, TimeZone).ToString("t", Culture).Replace('\u202f', ' ') : "");

    /// <summary>Goes to the last message. The thread then stays at the end.</summary>
    public void ScrollToEnd()
    {
        if (HasNewer)
        {
            isJumping = true;
            JumpToEndRequested?.Invoke(this, EventArgs.Empty);
            return;
        }
        placing++;
        isPlacing = false;
        isFollowing = true;
        FollowEnd();
    }

    /// <summary>
    /// Goes to a message, moves the focus to it, and marks it for a moment. The result is false if the thread does not have the
    /// message.
    /// </summary>
    /// <param name="id">The key of the message.</param>
    /// <param name="movesFocus">False leaves the focus where it is, for example in a search.</param>
    public bool ShowMessage(string id, bool movesFocus = true)
    {
        if (entries.FirstOrDefault(entry => entry.Id == id) is not { } entry) return false;
        Mark(id);
        timer ??= CreateTimer();
        timer.Start();
        Place(entry, height => Math.Max(0, (scroller!.ViewportHeight - height) / 2), movesFocus);
        return true;

        DispatcherQueueTimer CreateTimer()
        {
            var next = DispatcherQueue.CreateTimer();
            next.Interval = TimeSpan.FromSeconds(2);
            next.IsRepeating = false;
            next.Tick += (_, _) => Mark(null);
            return next;
        }

        void Mark(string? value)
        {
            marked = value;
            Queue();
        }
    }

    internal void ToggleSelection(string id)
    {
        if (SelectedIds is not { } selected) return;
        IReadOnlyList<string> next = selected.Contains(id) ? selected.Where(other => other != id).ToArray() : selected.Append(id).ToArray();
        SelectedIds = next;
        SelectedIdsChanged?.Invoke(this, next);
    }

    internal void Retry(CfChatMessage message)
    {
        // The button disappears, so the message gets the focus.
        RowOf(message.Id)?.Focus(FocusState.Programmatic);
        retry?.Invoke(this, message);
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        list = (ListView)GetTemplateChild("List");
        list.Footer = typing = new();
        list.ContainerContentChanging += (_, args) =>
        {
            if (args.ItemContainer.ContentTemplateRoot is not CfChatRow row) return;
            args.Handled = true;
            if (args.InRecycleQueue) row.Clear();
            else ShowRow(args.ItemContainer, row, (CfChatEntry)args.Item);
        };
        FollowContextRequests();
        list.Loaded += (_, _) =>
        {
            FindScroller();
            if (isOpening) Queue();
        };
        typing.SizeChanged += (_, _) => FollowEnd();
        ((Button)GetTemplateChild("NewButton")).Click += (_, _) =>
        {
            if (entries.FirstOrDefault(entry => unseen.Contains(entry.Id)) is { } first) Place(first, _ => EndTolerance, true);
        };
        ((Button)GetTemplateChild("EndButton")).Click += (_, _) => ScrollToEnd();
        // The rows are there in the first frame.
        entries = new(States().Select(state => new CfChatEntry(state)));
        list.ItemsSource = entries;
        ShowFrame();
        Queue();
    }

    void FollowContextRequests()
    {
        if (hasMenu || list is null || MessageFlyout is null) return;
        hasMenu = true;
        // A selectable text has a menu of its own and handles the event. The menu of the message takes its place.
        list.AddHandler(ContextRequestedEvent, new TypedEventHandler<UIElement, ContextRequestedEventArgs>(OnContextRequested), true);
    }

    void OnContextRequested(UIElement sender, ContextRequestedEventArgs args)
    {
        var element = args.OriginalSource as DependencyObject;
        while (element is not null and not ListViewItem) element = VisualTreeHelper.GetParent(element);
        if (element is not ListViewItem row || list!.ItemFromContainer(row) is not CfChatEntry entry) return;
        if (entry.State.Message is not { Variant: not CfMessageVariant.Event } message || MessageFlyout?.Invoke(message) is not { } flyout) return;
        args.Handled = true;
        flyout.ShowAt(row, args.TryGetPosition(row, out var point) ? new() { Position = point } : new());
    }

    void FindScroller()
    {
        if (scroller is not null || Find(list!) is not { } found) return;
        scroller = found;
        scroller.ViewChanged += (_, args) =>
        {
            if (!isPlacing && !isOpening)
            {
                // Rows with a new height can also move the end, so only a move to the start leaves it.
                if (IsAtEnd) isFollowing = true;
                else if (scroller.VerticalOffset < settledOffset - 1) isFollowing = false;
            }
            Settle();
            if (isFollowing && !IsAtEnd && !args.IsIntermediate) FollowEnd();
        };
        scroller.SizeChanged += (_, _) => FollowEnd();
        Panel?.SizeChanged += (_, _) => FollowEnd();

        static ScrollViewer? Find(DependencyObject root)
        {
            for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
            {
                var child = VisualTreeHelper.GetChild(root, index);
                if ((child as ScrollViewer ?? Find(child)) is { } found) return found;
            }
            return null;
        }
    }

    void Follow(object? old, object? next)
    {
        if (old is INotifyCollectionChanged before) before.CollectionChanged -= OnMessagesChanged;
        if (next is INotifyCollectionChanged after) after.CollectionChanged += OnMessagesChanged;
        Queue();
    }

    void OnMessagesChanged(object? sender, NotifyCollectionChangedEventArgs args) => Queue();

    void QueueAll()
    {
        version++;
        Queue();
    }

    /// <summary>Several changes at once, such as the messages and <see cref="HasNewer"/>, give one update.</summary>
    void Queue()
    {
        if (list is null || isQueued) return;
        isQueued = true;
        DispatcherQueue.TryEnqueue(DispatcherQueuePriority.High, () =>
        {
            isQueued = false;
            Update();
        });
    }

    List<CfChatRowState> States() => CfChatRowState.Create(
        Messages ?? Array.Empty<CfChatMessage>(), TimeZone, Culture, DateLabel, UnreadFrom, SelectedIds, marked, version);

    void ShowFrame()
    {
        AutomationProperties.SetName(list!, Label);
        list!.SetResource(PaddingProperty, IsNarrow ? "CfChatPaddingNarrow" : "CfChatPadding");
        ((TextBlock)GetTemplateChild("NewText")).Text = Labels.NewMessages;
        var end = (Button)GetTemplateChild("EndButton");
        AutomationProperties.SetName(end, Labels.LatestMessages);
        ToolTipService.SetToolTip(end, Labels.LatestMessages);
        var names = Typing is { Count: > 0 } people ? Labels.Typing(people) : "";
        if (names != typing!.Text)
        {
            typing.Text = names;
            CfAnnounce.Say(list!, names, "typing");
        }
        if (isFull == IsFullHeight) return;
        isFull = IsFullHeight;
        if (isFull)
        {
            MaxWidth = MaxHeight = double.PositiveInfinity;
            VerticalAlignment = VerticalAlignment.Stretch;
            CornerRadius = default;
        }
        else
        {
            // The values of the style come back.
            foreach (var property in (DependencyProperty[])[MaxWidthProperty, MaxHeightProperty, VerticalAlignmentProperty, CornerRadiusProperty]) ClearValue(property);
        }
    }

    void Update()
    {
        ShowFrame();
        var next = States();
        var places = new Dictionary<string, int>(entries.Count);
        for (var index = 0; index < entries.Count; index++) places.TryAdd(entries[index].Id, index);
        var lastKnown = next.FindLastIndex(state => places.ContainsKey(state.Message.Id));
        var wasPaging = isPaging;
        isPaging = HasNewer;
        hasAskedOlder = hasAskedNewer = false;
        if (lastKnown < 0)
        {
            // The first messages, or another conversation.
            entries = new(next.Select(state => new CfChatEntry(state)));
            list!.ItemsSource = entries;
            unseen.Clear();
            placing++;
            isPlacing = false;
            isFollowing = !isPaging;
            // The person wants the end, and these are the last messages.
            isOpening = !isJumping || isPaging;
            if (!isPaging) isJumping = false;
        }
        else
        {
            // A row that replaces a removed one, such as a sent message with its final key, is not a new message.
            var replaced = entries.Count - 1 - places[next[lastKnown].Message.Id];
            var added = next.Skip(lastKnown + 1 + replaced).Select(state => state.Message).ToArray();
            var received = added.Where(message => !message.IsOwn).ToArray();
            if (isPaging) isFollowing = false;
            if (isJumping && !isPaging) (isJumping, isFollowing) = (false, true);
            else if (!wasPaging && !isPaging)
            {
                if (received.Length < added.Length) isFollowing = true;
                else if (!isFollowing) unseen.UnionWith(received.Select(message => message.Id));
                CfAnnounce.Say(list!, string.Join("\n", received.Select(message => $"{message.Author}: {message.Text}")), "message");
            }
            var anchor = isFollowing || isPlacing || isOpening ? null : FindAnchor();
            Panel?.ItemsUpdatingScrollMode = isFollowing ? ItemsUpdatingScrollMode.KeepLastItemInView : ItemsUpdatingScrollMode.KeepItemsInView;
            CfChatEntry.Merge(entries, next, ShowChange);
            if (anchor is not null) list!.UpdateLayout();
            if (anchor is { } place && entries.Contains(place.Entry)) Place(place.Entry, height => place.Bottom - height);
        }
        unseen.IntersectWith(next.Select(state => state.Message.Id));
        if (isOpening) Open();
        else FollowEnd();
        if (!isPlacing) Settle();
    }

    /// <summary>The first visible message, and its end. The date and the name over it can disappear when older ones come.</summary>
    (CfChatEntry Entry, double Bottom)? FindAnchor()
    {
        if (scroller is null || Panel is not { FirstVisibleIndex: >= 0 } panel) return null;
        for (var index = panel.FirstVisibleIndex; index <= panel.LastVisibleIndex && index < entries.Count; index++)
        {
            if (Container(entries[index]) is { } container && TopOf(container) + container.ActualHeight is > 0 and var bottom) return (entries[index], bottom);
        }
        return null;
    }

    void Open()
    {
        FindScroller();
        if (!list!.IsLoaded || scroller is not { ViewportHeight: > 0 } || entries.Count == 0) return;
        isOpening = false;
        if (entries.FirstOrDefault(entry => entry.State.IsUnread) is { } unread) Place(unread, _ => scroller.ViewportHeight / 4);
        else FollowEnd();
    }

    void ShowChange(CfChatEntry entry, CfChatRowState old)
    {
        var status = entry.State.Message.Status;
        if (status != old.Message.Status && status is CfMessageStatus.Sending or CfMessageStatus.Failed) CfAnnounce.Say(list!, Labels.Of(status), "status");
        if (Container(entry) is { ContentTemplateRoot: CfChatRow row } container) ShowRow(container, row, entry);
    }

    void ShowRow(FrameworkElement container, CfChatRow row, CfChatEntry entry)
    {
        // A row makes its parts again. The focus stays in the content, or in the message if the part is gone.
        var focused = XamlRoot is null ? null : FocusManager.GetFocusedElement(XamlRoot) as Control;
        var (hasFocus, state) = (focused is not null && Contains(row, focused), focused?.FocusState ?? FocusState.Unfocused);
        row.Show(this, entry);
        if (hasFocus && state != FocusState.Unfocused)
        {
            row.UpdateLayout();
            if (!Contains(row, focused!) || !focused!.Focus(state)) (container as Control)?.Focus(state);
        }
        var message = entry.State.Message;
        AutomationProperties.SetName(container, message.Variant == CfMessageVariant.Event ? message.Text : string.Join(", ", ((string[])
        [
            message.Text.Length > 0 || message.LinkLabel is not null ? $"{message.Author}: {message.Text}{(message.Text.Length > 0 ? "" : message.LinkLabel)}" : message.Author,
            message.IsEdited ? Labels.Edited : "",
            TimeOf(message),
            Labels.Of(message.Status),
        ]).Where(part => part.Length > 0)));
    }

    static bool Contains(DependencyObject root, DependencyObject element)
    {
        for (var parent = element; parent is not null; parent = VisualTreeHelper.GetParent(parent)) if (parent == root) return true;
        return false;
    }

    /// <summary>The thread is at its place, and no change waits.</summary>
    internal bool IsSettled => !isQueued && !isOpening && !isPlacing && !isFollowQueued;

    /// <summary>The row of a message, if it exists. The content of the row is not set, because the row draws the message itself.</summary>
    internal ListViewItem? RowOf(string id) => entries.FirstOrDefault(entry => entry.Id == id) is { } entry ? Container(entry) : null;

    ListViewItem? Container(CfChatEntry entry) => list?.ContainerFromItem(entry) as ListViewItem;

    double TopOf(UIElement element) => element.TransformToVisual(scroller).TransformPoint(default).Y;

    /// <summary>
    /// Moves a row to a place in the visible part. The list knows the height of a row only when the row exists, so it can need
    /// some steps. On a slow computer, each of them can take long, so the end is the place and not a number of steps.
    /// </summary>
    async void Place(CfChatEntry entry, Func<double, double> top, bool isFocused = false)
    {
        if (scroller is null) return;
        var turn = ++placing;
        (isPlacing, isFollowing) = (true, false);
        var time = Stopwatch.StartNew();
        for (var stays = 0; stays < 2 && time.Elapsed < TimeSpan.FromSeconds(5);)
        {
            var isThere = false;
            if (Container(entry) is { } container)
            {
                var next = Math.Clamp(scroller.VerticalOffset + TopOf(container) - top(container.ActualHeight), 0, scroller.ScrollableHeight);
                isThere = Math.Abs(next - scroller.VerticalOffset) < 1;
                if (!isThere) scroller.ChangeView(null, next, null, true);
            }
            else
            {
                list!.ScrollIntoView(entry, ScrollIntoViewAlignment.Leading);
            }
            // The offset of the view is correct only after the next frame.
            await Task.Delay(20);
            if (turn != placing) return;
            stays = isThere ? stays + 1 : 0;
        }
        isPlacing = false;
        isFollowing = IsAtEnd;
        if (isFocused) Container(entry)?.Focus(FocusState.Programmatic);
        Settle();
    }

    /// <summary>Goes to the end after the next layout, if the thread stays there.</summary>
    void FollowEnd()
    {
        if (isOpening)
        {
            Queue();
            return;
        }
        if (!isFollowing || isFollowQueued) return;
        isFollowQueued = true;
        DispatcherQueue.TryEnqueue(() =>
        {
            isFollowQueued = false;
            if (!isFollowing || scroller is null || entries.Count == 0) return;
            if (Container(entries[^1]) is null) list!.ScrollIntoView(entries[^1]);
            else if (scroller.ScrollableHeight - scroller.VerticalOffset > 0.5) scroller.ChangeView(null, scroller.ScrollableHeight, null, true);
            Settle();
        });
    }

    /// <summary>Shows the buttons for the current place, and asks for more messages near an end of the list.</summary>
    void Settle()
    {
        if (scroller is null || isOpening) return;
        settledOffset = scroller.VerticalOffset;
        if (isFollowing)
        {
            unseen.Clear();
        }
        else if (unseen.Count > 0 && Panel is { LastVisibleIndex: >= 0 } panel)
        {
            var last = panel.LastVisibleIndex;
            // The last visible row can be there only in part.
            if (last < entries.Count && Container(entries[last]) is { } container && TopOf(container) + container.ActualHeight > scroller.ViewportHeight + 1) last--;
            unseen.IntersectWith(entries.Skip(last + 1).Select(entry => entry.Id));
        }
        ((CfBadge)GetTemplateChild("NewCount")).Content = CfFormat.Number(unseen.Count);
        var distance = scroller.ScrollableHeight - scroller.VerticalOffset;
        Toggle("NewButton", unseen.Count > 0);
        Toggle("EndButton", unseen.Count == 0 && !isFollowing && (HasNewer || distance > scroller.ViewportHeight / 2));
        if (isPlacing || scroller.ViewportHeight <= 0) return;
        // One view before the end.
        var (isNearStart, isNearEnd) = (HasOlder && scroller.VerticalOffset < scroller.ViewportHeight, HasNewer && distance < scroller.ViewportHeight);
        var (asksOlder, asksNewer) = (isNearStart && !hasAskedOlder, isNearEnd && !hasAskedNewer);
        (hasAskedOlder, hasAskedNewer) = (isNearStart, isNearEnd);
        if (asksOlder) OlderRequested?.Invoke(this, EventArgs.Empty);
        if (asksNewer) NewerRequested?.Invoke(this, EventArgs.Empty);

        void Toggle(string part, bool isShown)
        {
            var button = (Button)GetTemplateChild(part);
            // A button that disappears gives its focus to the list.
            if (!isShown && button.FocusState != FocusState.Unfocused) list!.Focus(FocusState.Programmatic);
            button.Visibility = isShown ? Visibility.Visible : Visibility.Collapsed;
        }
    }
}
