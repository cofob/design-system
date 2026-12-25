using System.Collections.ObjectModel;
using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.DesignSystem.Tests;

/// <summary>The parts of messages, the field, the thread, and the stickers.</summary>
[TestClass]
public class ChatTests
{
    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    static void Toggle(UIElement element) => ((IToggleProvider)Peer(element).GetPattern(PatternInterface.Toggle)).Toggle();

    [TestMethod]
    public Task Quote_has_buttons_only_with_listeners() => Ui.Run(async app =>
    {
        var quote = await app.Show(new CfMessageQuote { Width = 300, Author = "Ada", Text = "Can you bring the map?" });
        var (open, remove) = (quote.Part<Button>("Open"), quote.Part<Button>("Remove"));
        Assert.AreEqual("Ada: Can you bring the map?", Peer(quote).GetName());
        Assert.AreEqual(Visibility.Collapsed, open.Visibility);
        Assert.AreEqual(Visibility.Collapsed, remove.Visibility);
        var calls = "";
        quote.Click += (_, _) => calls += "open ";
        quote.RemoveRequested += (_, _) => calls += "remove";
        Ui.Click(open);
        Ui.Click(remove);
        Assert.AreEqual("open remove", calls);
        Assert.AreEqual("Remove quote", AutomationProperties.GetName(remove));
    });

    [TestMethod]
    public Task Reactions_toggle_and_keep_their_buttons() => Ui.Run(async app =>
    {
        var reactions = await app.Show(new CfReactions
        {
            Items = new CfReaction[] { new("up", "Thumbs up", "👍", 3, IsSelected: true), new("party", "Party", "🎉", 1, Title: "Ada") },
        });
        CfReactionButton[] Buttons() => [.. reactions.Descendants().OfType<CfReactionButton>()];
        var party = Buttons()[1];
        // Without a listener, the reactions are text.
        Assert.AreEqual(AutomationControlType.Text, Peer(party).GetAutomationControlType());
        Assert.IsNull(Peer(party).GetPattern(PatternInterface.Toggle));
        Assert.IsFalse(party.IsTabStop);
        reactions.Toggled += (_, item) => reactions.Items = reactions.Items!
            .Select(other => other == item ? item with { IsSelected = !item.IsSelected, Count = item.Count + (item.IsSelected ? -1 : 1) } : other)
            .Where(other => other.Count > 0).ToArray();
        Assert.IsTrue(party.IsTabStop);
        Toggle(party);
        Assert.AreSame(party, Buttons()[1]);
        Assert.IsTrue(party.IsChecked);
        Assert.AreEqual("Party 2", Peer(party).GetName());
        Toggle(party);
        Assert.AreEqual("Party 1", Peer(party).GetName());
        reactions.Items = reactions.Items!.Reverse().ToArray();
        Assert.AreSame(party, Buttons()[0]);
    });

    static readonly CfPollOption[] food = [new("bread", "Bread", 1), new("fruit", "Fruit", 3), new("tea", "Tea")];

    [TestMethod]
    [DataRow("", 4, "25,75,0")]
    [DataRow("bread,fruit", 6, "33,67,0")]
    [DataRow("tea", 5, "20,60,20")]
    public void Poll_counts_the_own_vote(string value, int total, string shares)
    {
        var results = CfPoll.Results(food, value.Split(',', StringSplitOptions.RemoveEmptyEntries));
        Assert.AreEqual(total, results.Total);
        Assert.AreEqual(shares, string.Join(',', results.Shares));
        Assert.AreEqual(0, CfPoll.Results(new CfPollOption[] { new("a", "A") }, Array.Empty<string>()).Shares[0]);
    }

    [TestMethod]
    public Task Poll_shows_the_votes_after_the_vote() => Ui.Run(async app =>
    {
        var poll = await app.Show(new CfPoll { Width = 300, Question = "What do you bring?", IsMultiple = true, Options = food });
        var values = new List<string>();
        poll.ValueChanged += (_, value) => values.Add(string.Join(',', value));
        var vote = poll.Part<Button>("Vote");
        Assert.IsFalse(vote.IsEnabled);
        Assert.AreEqual("4 votes", poll.Part<TextBlock>("Status").Text);
        foreach (var box in poll.Descendants().OfType<CheckBox>().Take(2).ToArray()) Toggle(box);
        Assert.IsTrue(vote.IsEnabled);
        Ui.Click(vote);
        Assert.AreEqual("6 votes", poll.Part<TextBlock>("Status").Text);
        Assert.AreEqual("Change vote", vote.Content);
        await Ui.Settle();
        Assert.AreEqual("Bread 33%", Peer(poll.Descendants().OfType<CheckBox>().First()).GetName());
        Assert.IsFalse(poll.Descendants().OfType<CheckBox>().First().IsEnabled);
        Ui.Click(vote);
        await Ui.Settle();
        // The last answers are still there.
        CollectionAssert.AreEqual(new bool?[] { true, true, false }, poll.Descendants().OfType<CheckBox>().Select(box => box.IsChecked).ToArray());
        Assert.IsTrue(vote.IsEnabled);
        CollectionAssert.AreEqual(new[] { "bread,fruit", "" }, values);
        poll.IsClosed = true;
        Assert.AreEqual("4 votes · Closed", poll.Part<TextBlock>("Status").Text);
        Assert.AreEqual(Visibility.Collapsed, vote.Visibility);
    });

    [TestMethod]
    public Task Poll_with_one_answer_uses_radio_buttons() => Ui.Run(async app =>
    {
        var poll = await app.Show(new CfPoll { Width = 300, Question = "What do you bring?", Options = food });
        var options = poll.Descendants().OfType<RadioButton>().ToArray();
        options[0].IsChecked = true;
        options[2].IsChecked = true;
        Assert.IsFalse(options[0].IsChecked);
        Ui.Click(poll.Part<Button>("Vote"));
        CollectionAssert.AreEqual(new[] { "tea" }, poll.Value.ToArray());
    });

    static readonly CfEmoji[] emoji =
        [new("smile", "Smile", "🙂", "happy"), new("laugh", "Laugh", "😄", "happy joke"), new("cafe", "Café", "☕", "drink")];

    [TestMethod]
    [DataRow("", "smile laugh cafe")]
    [DataRow("HAPPY", "smile laugh")]
    [DataRow(" joke  lau", "laugh")]
    [DataRow("cafe", "cafe")]
    [DataRow("happy drink", "")]
    public void Emoji_search_needs_all_words(string query, string expected) =>
        Assert.AreEqual(expected, string.Join(' ', CfEmojiPicker.Filter(emoji, query).Select(item => item.Id)));

    [TestMethod]
    public Task Emoji_picker_searches_and_creates_only_visible_items() => Ui.Run(async app =>
    {
        var many = Enumerable.Range(0, 2000).Select(index => new CfEmoji($"{index}", $"Emoji {index}", "🙂")).ToArray();
        var picker = await app.Show(new CfEmojiPicker
        {
            Width = 320,
            Groups = new CfEmojiGroup[] { new("few", "Few", emoji), new("many", "Many", many) },
        });
        await Ui.Settle();
        var items = picker.Descendants().OfType<GridViewItem>().ToArray();
        Assert.IsTrue(items.Length is > 3 and < 400, $"{items.Length} items");
        Assert.AreEqual("Smile", AutomationProperties.GetName(items[0]));
        // The cells fill the line.
        Assert.IsGreaterThanOrEqualTo(app.Number("CfControlHeightMd"), items[0].ActualWidth);
        picker.Part<TextBox>("Search").Text = "emoji 1999";
        await Ui.Settle();
        await Ui.Settle();
        Assert.HasCount(1, picker.Descendants().OfType<GridViewItem>().Where(item => item.Content is CfEmoji { Id: "1999" }));
        picker.Part<TextBox>("Search").Text = "nothing of this";
        await Ui.Settle();
        Assert.AreEqual(Visibility.Visible, picker.Part<TextBlock>("Empty").Visibility);
        Assert.AreEqual("Nothing found", picker.Part<TextBlock>("Empty").Text);
    });

    [TestMethod]
    public Task Sticker_is_a_text_or_a_picture() => Ui.Run(async app =>
    {
        var sticker = await app.Show(new CfSticker { Content = "New", Angle = 20 });
        Assert.AreEqual("New", Peer(sticker).GetName());
        Assert.AreEqual(AutomationControlType.Text, Peer(sticker).GetAutomationControlType());
        Assert.AreEqual(app.Brush("CfAccentBrush"), sticker.Foreground.Color());
        Assert.AreEqual(6, ((Microsoft.UI.Xaml.Media.RotateTransform)sticker.Part<Border>("Root").RenderTransform).Angle);
        Cf.SetTone(sticker, CfTone.Muted);
        Assert.AreEqual(app.Brush("CfTextBrush"), sticker.Foreground.Color());
        app.Theme.ColorMode = CfColorMode.Dark;
        await Ui.Settle();
        Assert.AreEqual(app.Token("SurfaceMuted", "Default"), sticker.Part<Border>("Root").Background.Color());
        app.Theme.ColorMode = CfColorMode.Light;
        await Ui.Settle();
        Assert.AreEqual(app.Token("SurfaceMuted"), sticker.Part<Border>("Root").Background.Color());
        sticker.Source = new Microsoft.UI.Xaml.Media.Imaging.WriteableBitmap(10, 10);
        AutomationProperties.SetName(sticker, "A smiling fox");
        await Ui.Settle();
        Assert.AreEqual(AutomationControlType.Image, Peer(sticker).GetAutomationControlType());
        Assert.AreEqual(160 * app.Number("CfDensityScale"), sticker.ActualWidth, 0.6);
    });

    [TestMethod]
    [DataRow("Hello", 0, 5, "**", "**Hello**", "Hello")]
    [DataRow("**Hello**", 2, 5, "**", "Hello", "Hello")]
    [DataRow("**Hello**", 2, 5, "*", "***Hello***", "Hello")]
    [DataRow("***Hello***", 3, 5, "*", "**Hello**", "Hello")]
    [DataRow("a word here", 1, 6, "~~", "a ~~word~~ here", "word")]
    [DataRow("a ", 2, 0, "`", "a ``", "")]
    public void Marks_go_around_the_selection(string value, int start, int length, string mark, string expected, string selected)
    {
        var (from, count, text, inset) = CfTextMarks.Toggle(value, start, length, mark);
        Assert.AreEqual(expected, value[..from] + text + value[(from + count)..]);
        Assert.AreEqual(selected, text[inset..^inset]);
    }

    [TestMethod]
    [DataRow("Hello @Ad", "Ad", 6)]
    [DataRow("@", "", 0)]
    [DataRow("line\r@bo", "bo", 5)]
    [DataRow("mail@example", null, 0)]
    [DataRow("@Ada ", null, 0)]
    public void Suggestions_need_a_word_with_the_sign(string text, string? query, int start)
    {
        var word = CfTextMarks.FindWord(text, new[] { "/", "@" });
        Assert.AreEqual(query, word?.Query);
        Assert.AreEqual(start, word?.Start ?? 0);
    }

    [TestMethod]
    public Task Composer_sends_the_text() => Ui.Run(async app =>
    {
        var result = new TaskCompletionSource<bool>();
        var sent = new List<string>();
        var composer = await app.Show(new CfMessageComposer { Width = 400 });
        composer.Send = text =>
        {
            sent.Add(text);
            return result.Task;
        };
        var (input, button) = (composer.Part<TextBox>("Input"), composer.Part<Button>("SendButton"));
        Assert.AreEqual("Message", AutomationProperties.GetName(input));
        Assert.IsFalse(button.IsEnabled);
        Assert.IsTrue(composer.OnKey(VirtualKey.Enter, false, false, false));
        Assert.IsEmpty(sent);
        input.Text = "One\rTwo ";
        await Ui.Settle();
        Assert.AreEqual("One\nTwo ", composer.Value);
        // Shift+Enter starts a new line.
        Assert.IsFalse(composer.OnKey(VirtualKey.Enter, false, true, false));
        Assert.IsTrue(composer.OnKey(VirtualKey.Enter, false, false, false));
        Assert.AreEqual("One\nTwo", sent.Single());
        Assert.IsTrue(input.IsReadOnly);
        // A second Enter does not send it again.
        composer.OnKey(VirtualKey.Enter, false, false, false);
        Assert.HasCount(1, sent);
        result.SetResult(false);
        await Ui.Settle();
        Assert.AreEqual("One\nTwo ", composer.Value);
        Assert.IsFalse(input.IsReadOnly);

        composer.Send = _ => throw new InvalidOperationException();
        Ui.Click(button);
        await Ui.Settle();
        Assert.AreEqual("The message was not sent.", composer.Error);
        Assert.AreEqual("One\nTwo ", composer.Value);
        Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(input));

        composer.Send = _ => Task.FromResult(true);
        Ui.Click(button);
        await Ui.Settle();
        Assert.AreEqual("", composer.Value);
        Assert.AreEqual("", input.Text);
        Assert.AreEqual("", composer.Error);
        composer.AllowsEmpty = true;
        Assert.IsTrue(button.IsEnabled);
    });

    [TestMethod]
    public Task Composer_grows_with_the_text() => Ui.Run(async app =>
    {
        var composer = await app.Show(new CfMessageComposer { Width = 400 });
        var height = composer.ActualHeight;
        composer.Value = "One\nTwo\nThree";
        await Ui.Settle();
        Assert.IsGreaterThan(height + 20, composer.ActualHeight);
        composer.Value = string.Concat(Enumerable.Repeat("Line\n", 60));
        await Ui.Settle();
        Assert.IsLessThan(260, composer.ActualHeight);
    });

    [TestMethod]
    public Task Composer_inserts_a_suggestion() => Ui.Run(async app =>
    {
        CfSuggestion[] people = [new("ada", "Ada Green", "Design", "@Ada"), new("bo", "Bo Lind")];
        var composer = await app.Show(new CfMessageComposer
        {
            Width = 400,
            Value = "Hello ",
            Suggestions = new CfSuggestions[]
            {
                new("@", "People", (query, _) => Task.FromResult<IReadOnlyList<CfSuggestion>>(
                    people.Where(person => person.Label.StartsWith(query, StringComparison.OrdinalIgnoreCase)).ToArray())),
            },
        });
        composer.InsertText("@");
        Assert.AreEqual("ada", composer.ActiveSuggestion?.Id);
        composer.OnKey(VirtualKey.Down, false, false, false);
        Assert.AreEqual("bo", composer.ActiveSuggestion?.Id);
        composer.OnKey(VirtualKey.Enter, false, false, false);
        await Ui.Settle();
        Assert.AreEqual("Hello @Bo Lind ", composer.Value);
        Assert.IsNull(composer.ActiveSuggestion);
        composer.InsertText("@a");
        composer.OnKey(VirtualKey.Tab, false, false, false);
        await Ui.Settle();
        Assert.AreEqual("Hello @Bo Lind @Ada ", composer.Value);
        composer.InsertText("@");
        composer.OnKey(VirtualKey.Escape, false, false, false);
        Assert.IsNull(composer.ActiveSuggestion);
        composer.InsertText("x");
        Assert.IsNull(composer.ActiveSuggestion);
    });

    [TestMethod]
    public Task Composer_takes_files_only_with_a_listener() => Ui.Run(async app =>
    {
        var composer = await app.Show(new CfMessageComposer { Width = 400 });
        composer.ToggleTextMark("**");
        Assert.AreEqual("****", composer.Value);
        composer.ToggleTextMark("**");
        Assert.AreEqual("", composer.Value);
        Assert.IsFalse(composer.AllowDrop);
        IReadOnlyList<CfUploadFile> files = Array.Empty<CfUploadFile>();
        composer.FilesReceived += (_, added) => files = added;
        Assert.IsTrue(composer.AllowDrop);
        composer.Receive(new CfUploadFile[] { new() { Name = "Route.pdf" } });
        Assert.HasCount(1, files);
    });

    static CfChatMessage Text(int number, string author = "Ada") => new($"{number}", author, $"Message {number}");

    static ScrollViewer Scroller(CfChatThread thread) => thread.List!.Descendants().OfType<ScrollViewer>().First();

    /// <summary>The row must exist: null in a method of WinUI ends the process and not only the test.</summary>
    static ListViewItem Row(CfChatThread thread, string id)
    {
        var row = thread.RowOf(id);
        Assert.IsNotNull(row, $"There is no row for the message {id}.");
        return row;
    }

    /// <summary>The thread is at its place, and the row exists.</summary>
    static async Task Arrive(CfChatThread thread, string id)
    {
        await Ui.Until(() => thread.IsSettled && thread.RowOf(id) is not null);
        await Ui.Settle();
    }

    static Task ArriveAtEnd(CfChatThread thread) => Ui.Until(() => thread.IsSettled && Scroller(thread).ViewportHeight > 0 && IsAtEnd(thread));

    static double Bottom(CfChatThread thread, string id)
    {
        var row = Row(thread, id);
        return row.TransformToVisual(thread).TransformPoint(default).Y + row.ActualHeight;
    }

    static bool IsAtEnd(CfChatThread thread) => Scroller(thread).ScrollableHeight - Scroller(thread).VerticalOffset < 2;

    [TestMethod]
    public void Rows_have_groups_and_dates()
    {
        CfChatMessage[] messages =
        [
            new("1", "Ada", "One") { Time = new(2026, 7, 19, 21, 0, 0, TimeSpan.Zero) },
            new("2", "Ada", "Two") { Time = new(2026, 7, 19, 21, 5, 0, TimeSpan.Zero) },
            new("3", "Ada", "Three") { Time = new(2026, 7, 19, 22, 5, 0, TimeSpan.Zero) },
            new("4", "Ada", "Ada joined") { Variant = CfMessageVariant.Event },
            new("5", "Ada", "Five"),
            new("6", "Ada", "Six") { IsOwn = true },
        ];
        var rows = CfChatRowState.Create(messages, TimeZoneInfo.FindSystemTimeZoneById("Europe/Berlin"), CultureInfo.GetCultureInfo("en-US"),
            day => day.Day == 20 ? "Today" : null, unreadFrom: "5", selected: new List<string> { "2" });
        Assert.AreEqual("July 19, 2026||Today|||", string.Join("|", rows.Select(row => row.Date)));
        Assert.AreEqual("101111", string.Concat(rows.Select(row => row.StartsGroup ? 1 : 0)));
        Assert.AreEqual("011111", string.Concat(rows.Select(row => row.EndsGroup ? 1 : 0)));
        Assert.AreEqual("5", rows.Single(row => row.IsUnread).Message.Id);
        Assert.AreEqual("2", rows.Single(row => row.IsSelected == true).Message.Id);
    }

    [TestMethod]
    [DataRow("en-GB", "20 July 2026")]
    [DataRow("de", "20. Juli 2026")]
    public void Dates_have_no_weekday(string language, string expected)
    {
        var rows = CfChatRowState.Create(new CfChatMessage[] { new("1", "Ada") { Time = new(2026, 7, 20, 7, 0, 0, TimeSpan.Zero) } }, TimeZoneInfo.Utc,
            CultureInfo.GetCultureInfo(language));
        Assert.AreEqual(expected, rows[0].Date);
    }

    [TestMethod]
    public void Changes_keep_the_other_rows()
    {
        static List<CfChatRowState> Rows(params int[] numbers) =>
            CfChatRowState.Create(numbers.Select(number => Text(number)).ToArray(), TimeZoneInfo.Utc, CultureInfo.InvariantCulture);
        var entries = new ObservableCollection<CfChatEntry>(Rows(1, 2, 3).Select(row => new CfChatEntry(row)));
        var second = entries[1];
        var changes = 0;
        entries.CollectionChanged += (_, _) => changes++;
        CfChatEntry.Merge(entries, Rows(-1, 0, 1, 2, 3, 4), (_, _) => { });
        Assert.AreEqual("-1 0 1 2 3 4", string.Join(" ", entries.Select(entry => entry.Id)));
        Assert.AreEqual(3, changes);
        Assert.AreSame(second, entries[3]);
        CfChatEntry.Merge(entries, Rows(4, 2, 9), (_, _) => { });
        Assert.AreEqual("4 2 9", string.Join(" ", entries.Select(entry => entry.Id)));
        Assert.AreSame(second, entries[1]);
    }

    [TestMethod]
    [DataRow("Mira", "Mira is typing")]
    [DataRow("Mira,Ada", "Mira and Ada are typing")]
    [DataRow("Mira,Ada,Bo", "Mira, Ada and Bo are typing")]
    [DataRow("Mira,Ada,Bo,Noor", "Several people are typing")]
    public void Typing_names_the_people(string names, string expected) => Assert.AreEqual(expected, new CfChatLabels().Typing(names.Split(',')));

    [TestMethod]
    public Task Long_thread_creates_few_rows_and_opens_at_the_end() => Ui.Run(async app =>
    {
        var messages = Enumerable.Range(0, 10_000).Select(number => Text(number)).ToArray();
        var thread = await app.Show(new CfChatThread { Width = 500, Messages = messages });
        await Arrive(thread, "9999");
        await ArriveAtEnd(thread);
        // The list gives the first rows back a moment after it moved to the end. A row with the focus would stay.
        await Ui.Until(() => thread.RowOf("0") is null);
        Assert.IsLessThan(100, thread.List!.Descendants().OfType<CfChatRow>().Count());

        Assert.IsTrue(thread.ShowMessage("5000"));
        await Arrive(thread, "5000");
        Assert.AreEqual(thread.ActualHeight / 2, Bottom(thread, "5000") - Row(thread, "5000").ActualHeight / 2, 40);
        Assert.IsLessThan(100, thread.List!.Descendants().OfType<CfChatRow>().Count());
        Assert.IsFalse(thread.ShowMessage("none"));

        thread.ScrollToEnd();
        await ArriveAtEnd(thread);
    });

    [TestMethod]
    public Task Older_messages_do_not_move_the_thread() => Ui.Run(async app =>
    {
        var messages = new ObservableCollection<CfChatMessage>(Enumerable.Range(1000, 10_000).Select(number => Text(number)));
        var thread = await app.Show(new CfChatThread { Width = 500, Messages = messages });
        thread.ShowMessage("1010");
        await Arrive(thread, "1010");
        var bottom = Bottom(thread, "1010");
        for (var number = 999; number >= 960; number--) messages.Insert(0, Text(number));
        await Arrive(thread, "1010");
        Assert.AreEqual(bottom, Bottom(thread, "1010"), 2);

        // The same at the start of the list.
        Scroller(thread).ChangeView(null, 0, null, true);
        await Ui.Until(() => Scroller(thread).VerticalOffset < 1);
        await Arrive(thread, "960");
        bottom = Bottom(thread, "960");
        for (var number = 959; number >= 920; number--) messages.Insert(0, Text(number));
        await Arrive(thread, "960");
        Assert.AreEqual(bottom, Bottom(thread, "960"), 2);
        Assert.IsLessThan(100, thread.List!.Descendants().OfType<CfChatRow>().Count());
    });

    [TestMethod]
    public Task Thread_follows_only_a_person_at_the_end() => Ui.Run(async app =>
    {
        var messages = new ObservableCollection<CfChatMessage>(Enumerable.Range(0, 60).Select(number => Text(number)));
        var thread = await app.Show(new CfChatThread { Width = 500, Height = 300, Messages = messages });
        await ArriveAtEnd(thread);
        messages.Add(Text(60));
        await Arrive(thread, "60");
        await ArriveAtEnd(thread);
        thread.Typing = new[] { "Ada" };
        await Ui.Settle();
        await ArriveAtEnd(thread);

        thread.ShowMessage("20");
        await Arrive(thread, "20");
        // The offset is an estimate of the list for the rows above, so it can change while the visible rows stay.
        var bottom = Bottom(thread, "20");
        messages.Add(Text(61));
        messages.Add(Text(62));
        await Ui.Until(() => thread.UnseenCount == 2);
        await Arrive(thread, "20");
        Assert.AreEqual(bottom, Bottom(thread, "20"), 2);
        Assert.AreEqual(2, thread.UnseenCount);
        var button = thread.Part<Button>("NewButton");
        Assert.AreEqual(Visibility.Visible, button.Visibility);
        Ui.Click(button);
        await Arrive(thread, "61");
        Assert.AreEqual(0, thread.UnseenCount);
        Assert.AreEqual(Visibility.Collapsed, button.Visibility);

        thread.ShowMessage("20");
        await Arrive(thread, "20");
        Assert.AreEqual(Visibility.Visible, thread.Part<Button>("EndButton").Visibility);
        // A message of the person goes to the end.
        messages.Add(Text(63) with { IsOwn = true });
        await Arrive(thread, "63");
        await ArriveAtEnd(thread);
        Assert.AreEqual(Visibility.Collapsed, thread.Part<Button>("EndButton").Visibility);
    });

    [TestMethod]
    public Task Thread_opens_at_the_new_messages_and_asks_for_older_ones() => Ui.Run(async app =>
    {
        var requests = 0;
        var thread = new CfChatThread { Width = 500, Height = 300, HasOlder = true, UnreadFrom = "30" };
        thread.Messages = Enumerable.Range(0, 60).Select(number => Text(number)).ToArray();
        thread.OlderRequested += (_, _) => requests++;
        await app.Show(thread);
        await Arrive(thread, "30");
        Assert.AreEqual(75, Row(thread, "30").TransformToVisual(thread).TransformPoint(default).Y, 4);
        Assert.AreEqual(0, requests);
        Scroller(thread).ChangeView(null, 100, null, true);
        await Ui.Until(() => requests > 0);
        Scroller(thread).ChangeView(null, 50, null, true);
        await Ui.Until(() => Math.Abs(Scroller(thread).VerticalOffset - 50) < 2);
        Assert.AreEqual(1, requests);
        thread.Messages = Enumerable.Range(-40, 100).Select(number => Text(number)).ToArray();
        await Ui.Settle();
        await Ui.Until(() => thread.IsSettled && Scroller(thread).VerticalOffset > 300);
        Assert.AreEqual(1, requests);
    });

    /// <summary>A new reaction makes the row again. The button in it keeps the focus.</summary>
    [TestMethod]
    public Task Changed_message_keeps_the_focus() => Ui.Run(async app =>
    {
        var button = new Button { Content = "Vote" };
        Func<UIElement> content = () => button;
        var message = new CfChatMessage("1", "Mira", "Poll") { Content = content };
        var menus = 0;
        var thread = new CfChatThread { Width = 500, Messages = new[] { message } };
        thread.MessageFlyout = _ =>
        {
            menus++;
            return null;
        };
        await app.Show(thread);
        await Arrive(thread, "1");
        Assert.IsTrue(button.Focus(FocusState.Programmatic));
        thread.Messages = new[] { message with { IsEdited = true } };
        await Arrive(thread, "1");
        Assert.AreEqual(button, FocusManager.GetFocusedElement(app.Root.XamlRoot));
        thread.Messages = new[] { message with { Content = null } };
        await Arrive(thread, "1");
        Assert.AreEqual(thread.RowOf("1"), FocusManager.GetFocusedElement(app.Root.XamlRoot));
        Assert.AreEqual(0, menus);
    });

    /// <summary>A row that the list removed must not stay for a screen reader.</summary>
    [TestMethod]
    public Task Settled_thread_has_only_rows_with_a_name_and_a_place_in_the_accessibility_tree() => Ui.Run(async app =>
    {
        var thread = new CfChatThread { Width = 500, Height = 300, UnreadFrom = "100" };
        thread.Messages = Enumerable.Range(0, 200).Select(number => Text(number)).ToArray();
        await app.Show(thread);
        await Arrive(thread, "100");
        await Check("open");
        Assert.IsTrue(thread.ShowMessage("10"));
        await Arrive(thread, "10");
        await Check("message");
        thread.ScrollToEnd();
        await ArriveAtEnd(thread);
        await Check("end");

        async Task Check(string place)
        {
            await Ui.Settle();
            var rows = FrameworkElementAutomationPeer.CreatePeerForElement(thread.List!).GetChildren().OfType<ItemAutomationPeer>().ToArray();
            Assert.IsNotEmpty(rows, place);
            foreach (var row in rows)
            {
                var name = row.GetName();
                Assert.IsFalse(string.IsNullOrEmpty(name), $"{place}: a row has no name, class {row.GetClassName()}");
                var size = row.GetBoundingRectangle();
                Assert.IsTrue(row.IsOffscreen() || size is { Width: > 0, Height: > 0 }, $"{place}: {name} has the size {size}");
            }
        }
    });

    [TestMethod]
    public Task Message_has_a_name_a_status_and_a_checkbox() => Ui.Run(async app =>
    {
        var retried = "";
        IReadOnlyList<string> selected = new[] { "1" };
        var thread = new CfChatThread
        {
            Width = 500,
            TimeZone = TimeZoneInfo.Utc,
            Language = "en-US",
            Messages = new CfChatMessage[]
            {
                new("1", "Ada", "Hello") { Time = new(2026, 7, 19, 9, 41, 0, TimeSpan.Zero), IsEdited = true },
                new("2", "Jonas", "Hi") { IsOwn = true, Status = CfMessageStatus.Failed },
            },
        };
        await app.Show(thread);
        await Arrive(thread, "2");
        Assert.AreEqual("Conversation", AutomationProperties.GetName(thread.List));
        Assert.AreEqual("Ada: Hello, Edited, 9:41 AM", AutomationProperties.GetName(Row(thread, "1")));
        Assert.AreEqual("Jonas: Hi, Not sent", AutomationProperties.GetName(Row(thread, "2")));
        Button[] Buttons() => [.. Row(thread, "2").Descendants().OfType<Button>()];
        Assert.IsEmpty(Buttons());
        thread.RetryRequested += (_, message) => retried = message.Id;
        await Ui.Settle();
        await Ui.Until(() => Buttons().Length > 0);
        Ui.Click(Buttons().Single());
        Assert.AreEqual("2", retried);

        Assert.IsEmpty(thread.List!.Descendants().OfType<CheckBox>());
        thread.SelectedIds = selected;
        thread.SelectedIdsChanged += (_, next) => selected = next;
        await Ui.Settle();
        CheckBox Box(string id) => Row(thread, id).Descendants().OfType<CheckBox>().Single();
        await Ui.Until(() => thread.List!.Descendants().OfType<CheckBox>().Count() == 2);
        Assert.AreEqual("Select message: Ada, 9:41 AM", AutomationProperties.GetName(Box("1")));
        Assert.IsTrue(Box("1").IsChecked);
        Toggle(Box("2"));
        Assert.AreEqual("1 2", string.Join(" ", selected));

        // Own messages are at the end, and the other ones at the start.
        double Start(string id) => ((CfChatRow)Row(thread, id).ContentTemplateRoot).Bubble!.TransformToVisual(thread).TransformPoint(default).X;
        Assert.IsLessThan(Start("2"), Start("1"));
    });

    [TestMethod]
    public Task Dots_end_at_the_edges_of_the_thread() => Ui.Run(async app =>
    {
        var thread = await app.Show(new CfChatThread { Width = 500, Height = 300, Messages = new[] { Text(1) } });
        await Check();
        (thread.Width, thread.Height) = (400, 200);
        await Check();
        (thread.Width, thread.Height) = (600, 400);
        await Check();

        async Task Check()
        {
            await Ui.Settle();
            var canvas = thread.Descendants().OfType<CfChatCanvas>().Single();
            var lines = canvas.Children.Cast<Microsoft.UI.Xaml.Shapes.Line>().ToArray();
            Assert.AreEqual(canvas.ActualWidth, lines.Max(line => line.X2), 1);
            Assert.IsLessThanOrEqualTo(canvas.ActualHeight, lines.Max(line => line.Y2));
            Assert.IsGreaterThan(canvas.ActualHeight - 28, lines.Max(line => line.Y2));
        }
    });
}
