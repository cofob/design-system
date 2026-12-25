using System.Collections.ObjectModel;
using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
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
        Assert.IsFalse(composer.AllowDrop);
        IReadOnlyList<CfUploadFile> files = Array.Empty<CfUploadFile>();
        composer.FilesReceived += (_, added) => files = added;
        Assert.IsTrue(composer.AllowDrop);
        composer.Receive(new CfUploadFile[] { new() { Name = "Route.pdf" } });
        Assert.HasCount(1, files);
    });
}
