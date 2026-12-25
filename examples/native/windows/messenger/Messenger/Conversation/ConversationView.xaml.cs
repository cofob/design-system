using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.Messenger.UI;

/// <summary>One open chat. Another chat gets a new view.</summary>
sealed partial class ConversationView : UserControl
{
    readonly Session session;
    readonly Action showInformation;
    readonly MessageMenu menu;
    readonly ComposerView? composer;
    readonly Button? mute;
    readonly Dictionary<string, MessageView> views = [];

    /// <summary>The messages of the thread with the values that they come from.</summary>
    readonly Dictionary<string, (Message Message, string Title, bool HasStatus, CfChatMessage Shown)> known = [];

    IReadOnlyList<Message> shown = [];
    string[] found = [];

    /// <summary>The visible result, counted from the newest one, or -1.</summary>
    int result = -1;

    public ConversationView(Session session, string id, Action showInformation)
    {
        (this.session, ChatId, this.showInformation) = (session, id, showInformation);
        InitializeComponent();
        var chat = Chat!;
        menu = new(session, id, edit => composer?.Edit(edit), Select);
        if (chat.CanWrite) composer = new(session, id);
        else
        {
            mute = new() { Variant = CfVariant.Ghost, HorizontalAlignment = HorizontalAlignment.Stretch };
            mute.Click += (_, _) => session.Store.Update(id, own => own with { Muted = !own.Muted });
        }
        Avatar.ProfilePicture = session.Files.Picture(chat.Image, 128);
        Avatar.DisplayName = chat.Title;
        if (Parts.IsOnline(chat)) Avatar.Badge = true;
        Thread.Label = $"Messages in {chat.Title}";
        Thread.Authors = chat.Kind == ChatKind.Group ? CfChatAuthors.Others : CfChatAuthors.None;
        // The line over the new messages stays while the chat is open.
        Thread.UnreadFrom = session.Store.UnreadOf(chat).First;
        Thread.DateLabel = day => Format.Day(day, session.Store.Now);
        Thread.MessageFlyout = message => Thread.SelectedIds is null ? menu.Create(message.Id) : null;
        Thread.Actions = MenuButtonOf;
        Pane.Footer = (object?)composer ?? mute;
        Update();
    }

    public string ChatId { get; }

    Chat? Chat => session.Store.Chat(ChatId);

    public void Update()
    {
        if (Chat is not { } chat) return;
        var (store, messages) = (session.Store, session.Store.Messages(ChatId));
        Pane.Title = chat.Title;
        Pane.Description = Format.Description(chat, store.TypingIn(ChatId), store.Now);
        Thread.Typing = store.TypingIn(ChatId).Select(People.FirstName).ToArray();
        mute?.Content = chat.Muted ? "Unmute" : "Mute";
        composer?.Update();
        ShowPinned(chat, messages);
        if (ReferenceEquals(messages, shown)) return;
        shown = messages;
        var lastOwn = messages.LastOrDefault(message => message is { IsMine: true, Event: false });
        Thread.Messages = messages.Select(message => ToShown(chat, message, message == lastOwn || message.Status is MessageStatus.Sending or MessageStatus.Failed)).ToArray();
        foreach (var gone in views.Keys.Except(messages.Select(message => message.Id)).ToArray()) views.Remove(gone);
        // A quote can show another message that changed.
        foreach (var message in messages) views.GetValueOrDefault(message.Id)?.Update(message);
        (Thread.Visibility, Empty.Visibility) = messages.Count > 0 ? (Visibility.Visible, Visibility.Collapsed) : (Visibility.Collapsed, Visibility.Visible);
        if (Thread.SelectedIds is { } selected)
        {
            Thread.SelectedIds = selected.Where(id => store.Message(ChatId, id) is not null).ToArray();
            ShowSelection(Thread, Thread.SelectedIds);
        }
        if (SearchBar.Visibility == Visibility.Visible) FindMessages();
    }

    /// <summary>Goes to a message. The search keeps the focus.</summary>
    public void Show(string message)
    {
        if (Thread.IsLoaded) Go();
        else Thread.Loaded += OnLoaded;

        void OnLoaded(object sender, RoutedEventArgs args)
        {
            Thread.Loaded -= OnLoaded;
            Go();
        }

        void Go() => Thread.ShowMessage(message);
    }

    public void FocusField() => composer?.FocusField();

    /// <summary>Saves the draft.</summary>
    public void Close() => composer?.Close();

    CfChatMessage ToShown(Chat chat, Message message, bool hasStatus)
    {
        if (known.TryGetValue(message.Id, out var last) && last.Message == message && last.Title == chat.Title && last.HasStatus == hasStatus) return last.Shown;
        var next = new CfChatMessage(message.Id, Format.Author(chat, message), message.Event ? message.Text : Format.Summary(message))
        {
            Time = message.Time,
            IsOwn = message.IsMine,
            IsEdited = message.Edited,
            Variant = message.Event ? CfMessageVariant.Event : MessageView.IsPlain(message) ? CfMessageVariant.Plain : CfMessageVariant.Bubble,
            Status = message.IsMine && hasStatus ? (CfMessageStatus)message.Status : CfMessageStatus.None,
            // The same function each time, so that the thread keeps the elements.
            Content = message.Event ? null : last.Shown?.Content ?? (() => ViewOf(message.Id).Create()),
        };
        known[message.Id] = (message, chat.Title, hasStatus, next);
        return next;
    }

    MessageView ViewOf(string id)
    {
        if (!views.TryGetValue(id, out var view)) views[id] = view = new(session, ChatId, known[id].Message);
        return view;
    }

    Button MenuButtonOf(CfChatMessage message)
    {
        Button button = null!;
        button = Parts.IconButton(Icons.More, "Message menu", () => menu.Create(message.Id)?.ShowAt(button), CfSize.Xs);
        return button;
    }

    void Retry(object? sender, CfChatMessage message) => session.Store.Retry(ChatId, message.Id);

    void OpenMenu(object sender, RoutedEventArgs args) => ChatMenu.Create(session, ChatId).ShowAt(MenuButton);

    void ToggleInformation(object sender, RoutedEventArgs args) => showInformation();

    void OnKey(object sender, KeyRoutedEventArgs args)
    {
        if (args.Key != VirtualKey.Escape || args.Handled) return;
        args.Handled = true;
        if (Thread.SelectedIds is not null) EndSelection();
        else if (SearchBar.Visibility == Visibility.Visible) ToggleSearch(sender, args);
        else args.Handled = false;
    }

    // ---- Pinned message ----

    void ShowPinned(Chat chat, IReadOnlyList<Message> messages)
    {
        var pinned = chat.PinnedMessages.Count == 0 ? null : messages.LastOrDefault(message => chat.PinnedMessages.Contains(message.Id));
        PinnedBar.Visibility = pinned is not null && SearchBar.Visibility == Visibility.Collapsed ? Visibility.Visible : Visibility.Collapsed;
        if (Equals(PinnedBar.Tag, pinned)) return;
        PinnedBar.Tag = pinned;
        if (pinned is null) return;
        var quote = new CfMessageQuote { Author = "Pinned message", Text = Format.Summary(pinned), RemoveLabel = "Unpin" };
        quote.Click += (_, _) => session.Navigator.Open(ChatId, pinned.Id);
        if (chat.CanWrite) quote.RemoveRequested += (_, _) => session.Store.TogglePin(ChatId, pinned.Id);
        PinnedBar.Toolbar = quote;
    }

    // ---- Search ----

    void ToggleSearch(object sender, RoutedEventArgs args)
    {
        var opens = SearchBar.Visibility == Visibility.Collapsed;
        SearchBar.Visibility = opens ? Visibility.Visible : Visibility.Collapsed;
        ShowPinned(Chat!, shown);
        if (opens)
        {
            SearchBar.UpdateLayout();
            FindMessages();
            SearchField.Focus(FocusState.Programmatic);
        }
        else
        {
            SearchField.Text = "";
            SearchButton.Focus(FocusState.Programmatic);
        }
    }

    void Find(AutoSuggestBox sender, AutoSuggestBoxTextChangedEventArgs args)
    {
        result = -1;
        FindMessages();
    }

    void FindMessages()
    {
        var query = SearchField.Text.Trim();
        found = query.Length == 0 ? [] : [.. shown.Where(message => message.Text.Contains(query, StringComparison.OrdinalIgnoreCase)).Select(message => message.Id)];
        OlderButton.IsEnabled = NewerButton.IsEnabled = found.Length > 0;
        ResultText.Text = query.Length == 0 ? "" : found.Length == 0 ? "No results" : result < 0 ? $"{found.Length} found" : $"{result + 1} of {found.Length}";
    }

    void ShowNextResult(AutoSuggestBox sender, AutoSuggestBoxQuerySubmittedEventArgs args) => ShowResult(result + 1);

    void ShowOlderResult(object sender, RoutedEventArgs args) => ShowResult(result + 1);

    void ShowNewerResult(object sender, RoutedEventArgs args) => ShowResult(result - 1);

    void ShowResult(int index)
    {
        if (found.Length == 0) return;
        result = (index + found.Length) % found.Length;
        Thread.ShowMessage(found[^(result + 1)], false);
        FindMessages();
    }

    // ---- Selection ----

    void Select(string id)
    {
        Thread.Actions = null;
        Thread.SelectedIds = new[] { id };
        ShowSelection(Thread, Thread.SelectedIds);
    }

    void EndSelection()
    {
        Thread.SelectedIds = null;
        Thread.Actions = MenuButtonOf;
        Pane.Footer = (object?)composer ?? mute;
        composer?.FocusField();
    }

    void ShowSelection(object? sender, IReadOnlyList<string> ids)
    {
        if (Pane.Footer is not CfActionBar bar)
        {
            Pane.Footer = bar = new()
            {
                Actions = new StackPanel
                {
                    Orientation = Orientation.Horizontal,
                    Gap = CfGap.Xs,
                    Children =
                    {
                        Parts.IconButton(Icons.Copy, "Copy", () => End(own => menu.Copy(shown.Where(message => own.Contains(message.Id))))),
                        Parts.IconButton(Icons.Forward, "Forward", () => End(async own => await Dialogs.Forward(session, ChatId, own))),
                        Parts.IconButton(Icons.Delete, "Delete", () => End(menu.Delete)),
                        Parts.IconButton(Icons.Close, "Cancel", EndSelection),
                    },
                },
            };
        }
        bar.Content = Format.Messages(ids.Count);
        foreach (var button in ((StackPanel)bar.Actions!).Children.OfType<Button>().SkipLast(1)) button.IsEnabled = ids.Count > 0;

        void End(Action<IReadOnlyList<string>> run)
        {
            // The messages keep the order of the conversation.
            string[] selected = [.. shown.Select(message => message.Id).Where(Thread.SelectedIds!.Contains)];
            EndSelection();
            run(selected);
        }
    }
}
