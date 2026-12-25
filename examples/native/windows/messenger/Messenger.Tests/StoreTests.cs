namespace Cofob.Messenger.Tests;

[TestClass]
public class StoreTests
{
    [TestMethod]
    public void First_data_has_all_chats()
    {
        using var app = new TestApp();
        Assert.HasCount(16, app.Store.Chats);
        Assert.HasCount(4000, app.Store.Messages("frontend"));
        Assert.IsTrue(app.Store.Messages("frontend").Zip(app.Store.Messages("frontend").Skip(1)).All(pair => pair.First.Time <= pair.Second.Time));
        Assert.AreEqual("ridge", app.Store.SortedChats.First().Id);
        var unread = app.Store.UnreadOf(app.Store.Chat("ridge")!);
        Assert.AreEqual((2, true, "r18"), (unread.Count, unread.HasMention, unread.First));
        // The muted chats do not count.
        Assert.AreEqual(4, app.Store.UnreadCount);
        Assert.HasCount(48, app.Store.Message("ridge", "r12")!.Voice!.Waveform);
        Assert.AreEqual("👍", app.Store.Message("ridge", "r4")!.Reactions[0].Emoji);
        Assert.HasCount(4, app.Store.Message("ridge", "r7")!.Photos);
        Assert.AreEqual(MessageStatus.Sent, app.Store.Message("jonas", "j2")!.Status);
    }

    [TestMethod]
    public void Sent_message_is_read_and_gets_an_answer()
    {
        using var app = new TestApp();
        app.Store.Update("ada", chat => chat with { ReplyTo = "a11", Draft = "Is it" });
        app.Store.Send("ada", new() { Text = "Is it cold?" });
        var id = app.Store.Messages("ada")[^1].Id;
        Assert.AreEqual((MessageStatus.Sending, "a11"), (app.Store.Message("ada", id)!.Status, app.Store.Message("ada", id)!.ReplyTo));
        Assert.AreEqual(("", null), (app.Store.Chat("ada")!.Draft, app.Store.Chat("ada")!.ReplyTo));
        app.Clock.Move(0.7);
        Assert.AreEqual(MessageStatus.Sent, app.Store.Message("ada", id)!.Status);
        app.Clock.Move(1);
        Assert.AreEqual(MessageStatus.Read, app.Store.Message("ada", id)!.Status);
        app.Clock.Move(1.5);
        Assert.AreEqual("typing…", Format.Description(app.Store.Chat("ada")!, app.Store.TypingIn("ada"), app.Clock.Now));
        Message? received = null;
        app.Simulation.Received += (_, message) => received = message;
        app.Clock.Move(5);
        Assert.IsEmpty(app.Store.TypingIn("ada"));
        Assert.AreEqual("ada", received?.Author);
        Assert.AreEqual(received, app.Store.Messages("ada")[^1]);
    }

    [TestMethod]
    public void Message_without_a_network_fails_and_can_be_sent_again()
    {
        using var app = new TestApp { IsOnline = false };
        app.Store.Send("saved", new() { Text = "Note" });
        app.Clock.Move(1);
        var id = app.Store.Messages("saved")[^1].Id;
        Assert.AreEqual(MessageStatus.Failed, app.Store.Message("saved", id)!.Status);
        app.IsOnline = true;
        app.Store.Retry("saved", id);
        app.Clock.Move(1);
        Assert.AreEqual(MessageStatus.Sent, app.Store.Message("saved", id)!.Status);
    }

    [TestMethod]
    public void State_is_there_after_a_restart()
    {
        using var app = new TestApp();
        app.Store.ToggleReaction("ridge", "r2", "🎉");
        app.Store.Delete("ridge", ["r3"]);
        app.Store.Change(settings => settings with { Activity = false, AnimatedStickers = false, Density = Density.Comfortable, Theme = Theme.Light });
        app.Store.Send("ridge", new() { Text = "One" });
        app.Store.AddFolder("Later");
        app.Clock.Move(0.4);
        app.Store.Send("ridge", new() { Text = "Two" });
        app.Store.Save();
        Assert.IsLessThan(40_000, app.Store.Storage.StateSize);

        var next = app.Start();
        Assert.AreEqual("🎉", next.Message("ridge", "r2")!.Reactions[^1].Emoji);
        Assert.IsNull(next.Message("ridge", "r3"));
        Assert.AreEqual(app.Store.Settings, next.Settings);
        Assert.AreEqual("Later", next.Folders[^1].Name);
        // The app closed before the message was sent.
        Assert.AreEqual(("Two", MessageStatus.Failed), (next.Messages("ridge")[^1].Text, next.Messages("ridge")[^1].Status));
        Assert.HasCount(4000, next.Messages("frontend"));

        next.Reset();
        Assert.IsNotNull(next.Message("ridge", "r3"));
        Assert.HasCount(2, next.Folders);
        Assert.AreEqual((Theme.Light, true), (next.Settings.Theme, next.Settings.Activity));
    }

    [TestMethod]
    [DataRow("{ \"Version\": 1, ")]
    [DataRow("{ \"Version\": 2 }")]
    [DataRow("")]
    public void Broken_state_starts_with_the_first_data_and_stays_in_a_copy(string text)
    {
        using var app = new TestApp();
        var photo = app.Store.Storage.Add([1, 2, 3], ".jpg");
        File.WriteAllText(Path.Combine(app.Folder, "state.json"), text);
        var next = app.Start();
        Assert.HasCount(16, next.Chats);
        var copy = Directory.GetFiles(app.Folder, "state-damaged-*.json").Single();
        Assert.Contains(copy, next.Storage.ReadError!);
        next.AddFolder("Later");
        next.Save();
        Assert.IsTrue(next.IsSaved);
        Assert.AreEqual(text, File.ReadAllText(copy));
        Assert.IsTrue(File.Exists(next.Storage.PathOf(photo)));
        Assert.IsNull(app.Start().Storage.ReadError);
    }

    [TestMethod]
    public void State_that_another_program_holds_is_not_replaced()
    {
        using var app = new TestApp();
        app.Store.AddFolder("Later");
        app.Store.Save();
        var path = Path.Combine(app.Folder, "state.json");
        Store next;
        using (File.Open(path, FileMode.Open, FileAccess.Read, FileShare.None)) next = app.Start();
        Assert.IsNotNull(next.Storage.ReadError);
        next.AddFolder("Other");
        next.Save();
        Assert.IsFalse(next.IsSaved);
        Assert.AreEqual("Later", app.Start().Folders[^1].Name);
    }

    [TestMethod]
    public void Deleted_chat_and_messages_come_back_with_undo()
    {
        using var app = new TestApp();
        var before = app.Store.Messages("ada");
        var restore = app.Store.Delete("ada", ["a3", "a5"]);
        Assert.HasCount(before.Count - 2, app.Store.Messages("ada"));
        restore();
        CollectionAssert.AreEqual(before.ToArray(), app.Store.Messages("ada").ToArray());
        restore = app.Store.DeleteChat("ada");
        Assert.IsNull(app.Store.Chat("ada"));
        restore();
        Assert.AreEqual("Ada Reyes", app.Store.Chat("ada")!.Title);
        Assert.HasCount(before.Count, app.Store.Messages("ada"));
    }

    [TestMethod]
    public void Forwarded_message_has_the_first_author_and_no_vote()
    {
        using var app = new TestApp();
        app.Store.Vote("ridge", "r5", ["sat"]);
        app.Store.Forward("ridge", ["r5", "r6"], "ada");
        var added = app.Store.Messages("ada").TakeLast(2).ToArray();
        Assert.AreEqual("Ada Reyes", added[0].ForwardedFrom);
        Assert.IsEmpty(added[0].Poll!.Vote);
        Assert.AreEqual("Mei Okafor", added[1].ForwardedFrom);
        app.Store.Forward("saved", ["s2"], "ada");
        Assert.AreEqual("Nora Quist", app.Store.Messages("ada")[^1].ForwardedFrom);
    }

    [TestMethod]
    public void Events_come_one_after_the_other_and_end()
    {
        using var app = new TestApp();
        app.Simulation.Start();
        app.Clock.Move(8.1);
        Assert.HasCount(1, app.Store.TypingIn("mei"));
        app.Clock.Move(300);
        Assert.AreEqual(8, app.Store.Events);
        Assert.AreEqual("And the adapter, if you have it.", app.Store.Messages("mei")[^1].Text);
        Assert.AreEqual("releases", app.Store.Chats.Single(chat => app.Store.Messages(chat.Id).Any(message => message.Text.StartsWith("**5.3**"))).Id);
    }

    [TestMethod]
    [DataRow("https://example.com", "https://example.com/")]
    [DataRow("//example.com/a", "https://example.com/a")]
    [DataRow("mailto:ada@example.com", "mailto:ada@example.com")]
    [DataRow("b", null)]
    [DataRow("/b", null)]
    [DataRow("#b", null)]
    [DataRow("?b", null)]
    [DataRow("https://", null)]
    [DataRow(@"\\server\folder", null)]
    [DataRow("file://server/folder", null)]
    [DataRow("other-app:run", null)]
    [DataRow("", null)]
    public void Links_out_of_the_app_have_a_known_protocol(string address, string? expected) => Assert.AreEqual(expected, Navigator.External(address)?.AbsoluteUri);

    [TestMethod]
    public void Links_open_a_chat_a_message_and_a_person()
    {
        using var app = new TestApp();
        var navigator = new Navigator(chat => app.Store.Chat(chat) is not null);
        Assert.IsFalse(navigator.Follow("https://example.com", app.Store));
        navigator.Open("ridge");
        Assert.IsTrue(navigator.Follow(Navigator.Address("ada", "a3"), app.Store));
        Assert.AreEqual(new Route("ada", "a3"), navigator.Route);
        app.Store.DeleteChat("sam");
        Assert.IsTrue(navigator.Follow(Navigator.Address("sam"), app.Store));
        Assert.AreEqual("Sam Oduya", app.Store.Chat("sam")!.Title);
        navigator.GoBack();
        Assert.AreEqual("ada", navigator.Route.Chat);
        navigator.Open("mei");
        app.Store.DeleteChat("ada");
        navigator.GoBack();
        Assert.AreEqual("ridge", navigator.Route.Chat);
        navigator.Close();
        Assert.IsNull(navigator.Route.Chat);
        Assert.IsFalse(navigator.CanGoBack);
    }

    [TestMethod]
    public void Search_finds_chats_people_and_messages()
    {
        using var app = new TestApp();
        app.Store.DeleteChat("sam");
        var results = SearchResults.Find(app.Store, "sam");
        Assert.AreEqual("sam", results.People.Single().Id);
        results = SearchResults.Find(app.Store, "bridge");
        CollectionAssert.AreEqual((string[])["r7", "t1"], results.Messages.Select(found => found.Message.Id).ToArray());
    }

    [TestMethod]
    public void Files_get_a_source_and_a_size()
    {
        using var app = new TestApp();
        var source = app.Store.Storage.Add([1, 2, 3], ".wav");
        Assert.IsTrue(File.Exists(app.Store.Storage.PathOf(source)));
        Assert.AreEqual(3, app.Store.Storage.FilesSize);
        Assert.IsNull(app.Store.Storage.PathOf("media/lake.jpg"));
        app.Store.Reset();
        Assert.AreEqual(0, app.Store.Storage.FilesSize);
    }
}
