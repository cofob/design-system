using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.Messenger.UI;

/// <summary>Writes, answers, and changes messages.</summary>
sealed partial class ComposerView : UserControl
{
    readonly Session session;
    readonly string chatId;
    readonly StackPanel top = new() { Gap = CfGap.Sm };
    readonly Dictionary<string, CfUploadFile> uploads = [];
    Microphone? microphone;
    IDisposable? saving;
    string? editing;

    /// <summary>The text of a change is not a draft. The draft waits here.</summary>
    string draft;

    (string? Editing, Message? Shown, int Files) header;

    public ComposerView(Session session, string chatId)
    {
        (this.session, this.chatId) = (session, chatId);
        InitializeComponent();
        var chat = session.Store.Chat(chatId)!;
        Field.Value = draft = chat.Draft;
        Field.Send = Send;
        Field.Suggestions = new CfSuggestions[]
        {
            new("@", "People", (query, _) => Task.FromResult(FindPeople(query))),
            new(":", "Emoji", (query, _) => Task.FromResult(FindEmoji(query))),
        };
        PollItem.Visibility = chat.Kind == ChatKind.Group ? Visibility.Visible : Visibility.Collapsed;
        EmojiButton.Flyout = EmojiFlyout.Create(Field.InsertText, sticker => Store.Send(chatId, new() { Sticker = sticker }));
        Update();
    }

    Store Store => session.Store;

    IReadOnlyList<CfSuggestion> FindPeople(string query) => (Store.Chat(chatId)?.Members ?? []).Select(member => People.Find(member.Id)).OfType<Person>()
        .Where(person => $"{person.Name} {person.Username}".Contains(query, StringComparison.OrdinalIgnoreCase))
        .Select(person => new CfSuggestion(person.Id, person.Name, $"@{person.Username}", $"@{person.Username}")).ToArray();

    static IReadOnlyList<CfSuggestion> FindEmoji(string query) => query.Length < 2 ? Array.Empty<CfSuggestion>()
        : EmojiList.Find(query).Take(6).Select(emoji => new CfSuggestion(emoji.Id, $"{emoji.Id} {emoji.Label}", "", emoji.Id)).ToArray();

    public void FocusField() => Field.FocusInput();

    /// <summary>Shows the message that this one answers or changes, and the files.</summary>
    public void Update()
    {
        if (Store.Chat(chatId) is not { } chat) return;
        if (editing is not null && Store.Message(chatId, editing) is null) Edit(null);
        var target = Store.Message(chatId, editing ?? chat.ReplyTo);
        var next = (editing, target, uploads.Count);
        if (next == header) return;
        var isNewTarget = target is not null && target.Id != header.Shown?.Id;
        header = next;
        top.Children.Clear();
        if (target is not null)
        {
            var quote = new CfMessageQuote
            {
                Author = editing is null ? Format.Author(chat, target) : "Edit message",
                Text = Format.Summary(target),
                RemoveLabel = editing is null ? "Cancel reply" : "Cancel editing",
            };
            quote.RemoveRequested += (_, _) => CancelTarget();
            top.Children.Add(quote);
        }
        if (uploads.Count > 0)
        {
            var list = new CfAttachmentList { Items = uploads.Select(upload => new CfAttachment(upload.Key, upload.Value.Name, upload.Value.Size, upload.Value.Thumbnail)).ToArray() };
            list.RemoveRequested += (_, item) =>
            {
                uploads.Remove(item.Id);
                Update();
            };
            top.Children.Add(list);
        }
        Field.Header = top.Children.Count > 0 ? top : null;
        Field.AllowsEmpty = uploads.Count > 0;
        Field.SendLabel = editing is null ? "Send" : "Save";
        AttachButton.Visibility = editing is null ? Visibility.Visible : Visibility.Collapsed;
        ShowVoiceButton();
        if (isNewTarget) Field.FocusInput();
    }

    void ShowVoiceButton() =>
        VoiceButton.Visibility = uploads.Count == 0 && string.IsNullOrWhiteSpace(Field.Value) ? Visibility.Visible : Visibility.Collapsed;

    /// <summary>Changes a message. Null goes back to the draft.</summary>
    public void Edit(string? id)
    {
        if (editing is null) draft = Field.Value;
        editing = id;
        Field.Value = Store.Message(chatId, id)?.Text ?? draft;
        Update();
        Field.FocusInput();
    }

    void CancelTarget()
    {
        if (editing is not null) Edit(null);
        else Store.Update(chatId, chat => chat with { ReplyTo = null });
        Field.FocusInput();
    }

    void EditLast(object sender, KeyRoutedEventArgs args)
    {
        if (args.Key != VirtualKey.Up || Field.Value.Length > 0 || uploads.Count > 0) return;
        if (Store.Messages(chatId).LastOrDefault(message => message.IsMine) is not { CanEdit: true } last) return;
        args.Handled = true;
        Edit(last.Id);
    }

    void Cancel(object sender, KeyRoutedEventArgs args)
    {
        if (args.Key != VirtualKey.Escape || args.Handled || header.Shown is null) return;
        args.Handled = true;
        CancelTarget();
    }

    // ---- Draft ----

    void KeepDraft(object? sender, string value)
    {
        ShowVoiceButton();
        if (editing is not null) return;
        draft = value;
        saving ??= Store.After(TimeSpan.FromMilliseconds(400), SaveDraft);
    }

    void SaveDraft()
    {
        saving?.Dispose();
        saving = null;
        Store.Update(chatId, chat => chat.Draft == draft ? chat : chat with { Draft = draft });
    }

    public void Close()
    {
        StopRecording(this, EventArgs.Empty);
        SaveDraft();
    }

    // ---- Sending ----

    async Task<bool> Send(string text)
    {
        if (editing is { } id)
        {
            Store.Edit(chatId, id, text);
            Edit(null);
            // The field has the draft again.
            return false;
        }
        var content = new Message();
        if (uploads.Count > 0)
        {
            content = await Uploads.ToMessage(uploads.Values, Store.Storage);
            uploads.Clear();
        }
        draft = "";
        Store.Send(chatId, content with { Text = text });
        return true;
    }

    void AddFiles(object? sender, IReadOnlyList<CfUploadFile> files)
    {
        foreach (var file in files.Where(file => !Uploads.IsTooLarge(file))) uploads[Guid.NewGuid().ToString("N")] = file;
        if (files.Any(Uploads.IsTooLarge)) session.Toasts.Show("The limit for a file is 25 MB", tone: CfTone.Warning);
        Update();
        Field.FocusInput();
    }

    async void ChooseMedia(object sender, RoutedEventArgs args) => await Choose(true);

    async void ChooseFile(object sender, RoutedEventArgs args) => await Choose(false);

    async Task Choose(bool isMedia)
    {
        var files = await Uploads.Choose(XamlRoot.ContentIslandEnvironment.AppWindowId, isMedia);
        if (files.Count > 0) AddFiles(this, files);
    }

    async void SendPoll(object sender, RoutedEventArgs args)
    {
        if (await Dialogs.CreatePoll(session) is { } poll) Store.Send(chatId, new() { Poll = poll });
    }

    async void SendPlace(object sender, RoutedEventArgs args)
    {
        if (await Dialogs.CreatePlace(session) is { } place) Store.Send(chatId, new() { Place = place });
    }

    async void SendContact(object sender, RoutedEventArgs args)
    {
        if (await Dialogs.ChoosePerson(session, "Send a contact") is { } person) Store.Send(chatId, new() { Contact = person.Id });
    }

    void Mark(object sender, RoutedEventArgs args) => Field.ToggleTextMark((string)((FrameworkElement)sender).Tag);

    // ---- Voice messages ----

    async void Record(object sender, RoutedEventArgs args)
    {
        (Recorder.Status, Recorder.Duration, Recorder.Levels) = (CfVoiceRecorderStatus.Waiting, TimeSpan.Zero, null);
        (Field.Visibility, Recorder.Visibility) = (Visibility.Collapsed, Visibility.Visible);
        var opened = await Microphone.Open();
        if (Recorder.Visibility == Visibility.Collapsed)
        {
            opened?.Dispose();
            return;
        }
        microphone = opened;
        Recorder.Status = opened is null ? CfVoiceRecorderStatus.Unavailable : CfVoiceRecorderStatus.Recording;
        opened?.Changed += () => (Recorder.Duration, Recorder.Levels) = (opened.Recording.Duration, opened.Recording.Levels.ToArray());
    }

    void StopRecording(object? sender, EventArgs args)
    {
        microphone?.Dispose();
        microphone = null;
        if (Recorder.Visibility == Visibility.Collapsed) return;
        (Field.Visibility, Recorder.Visibility) = (Visibility.Visible, Visibility.Collapsed);
        Field.UpdateLayout();
        Field.FocusInput();
    }

    void SendRecording(object? sender, EventArgs args)
    {
        var recording = microphone?.Recording;
        StopRecording(sender, args);
        if (recording is null || recording.Duration < TimeSpan.FromSeconds(0.5)) return;
        var source = Store.Storage.Add(recording.ToWav(), ".wav");
        Store.Send(chatId, new() { Voice = new(source, recording.Duration.TotalSeconds, recording.Waveform()) });
    }
}
