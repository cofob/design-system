namespace Cofob.Messenger.Tests;

[TestClass]
public class FormatTests
{
    [TestMethod]
    [DataRow("**5.2**\n\n- One\n- Two", "5.2 One, Two")]
    [DataRow("- [x] Call the dentist\n- [ ] Passport photos", "Call the dentist, Passport photos")]
    [DataRow("Run `npm test`, *please*", "Run npm test, please")]
    [DataRow("See [the site](https://example.com)", "See the site")]
    public void Plain_text(string text, string expected) => Assert.AreEqual(expected, Format.PlainText(text));

    [TestMethod]
    [DataRow("😅", true)]
    [DataRow("❤️ 👍", true)]
    [DataRow("👨‍👩‍👧", true)]
    [DataRow("⛵", true)]
    [DataRow("👍👍👍👍", false)]
    [DataRow("1", false)]
    [DataRow("Ok 👍", false)]
    [DataRow("", false)]
    public void Large_emoji(string text, bool expected) => Assert.AreEqual(expected, Format.IsLargeEmoji(new() { Text = text }));

    [TestMethod]
    public void Names_become_links_but_not_in_code() => Assert.AreEqual(
        "[@ada](cofob-messenger://chat/ada), `@ada`, @nobody, a@ada", Format.LinkNames("@ada, `@ada`, @nobody, a@ada"));

    [TestMethod]
    public void Time_of_today_of_this_week_and_before()
    {
        var now = new DateTimeOffset(new DateTime(2026, 5, 14, 12, 0, 0, DateTimeKind.Local));
        Assert.AreEqual("09:05", Format.Time(now.AddHours(-3).AddMinutes(5), now));
        Assert.AreEqual("Wed", Format.Time(now.AddDays(-1), now));
        Assert.AreEqual("4 May", Format.Time(now.AddDays(-10), now));
        Assert.AreEqual("Yesterday", Format.Day(new(2026, 5, 13), now));
        Assert.IsNull(Format.Day(new(2026, 5, 12), now));
    }

    [TestMethod]
    public void Summary_of_each_content()
    {
        Assert.AreEqual("👍 Sticker", Format.Summary(new() { Sticker = "animated-chris/026" }));
        Assert.AreEqual("Voice message, 1:05", Format.Summary(new() { Voice = new("", 65, []) }));
        Assert.AreEqual("a.pdf, b.pdf", Format.Summary(new() { Files = [new("1", "a.pdf", 1), new("2", "b.pdf", 1)] }));
        var group = new Chat { Id = "g", Title = "G", Kind = ChatKind.Group };
        Assert.AreEqual("Ada: Hi", Format.SummaryInChat(group, new() { Author = "ada", Text = "Hi" }));
        Assert.AreEqual("You: Hi", Format.SummaryInChat(group with { Kind = ChatKind.Person }, new() { Text = "Hi" }));
        Assert.AreEqual("Hi", Format.SummaryInChat(group with { Kind = ChatKind.Saved }, new() { Text = "Hi" }));
        Assert.AreEqual("You left", Format.SummaryInChat(group, new() { Event = true, Text = "You left" }));
    }

    [TestMethod]
    public void Stickers_and_emoji_are_there()
    {
        Assert.AreEqual("https://sticks.cfb.wtf/animated-chris/026.animated.708d5f80b56c.webp", $"{Stickers.Find("animated-chris/026")!.Source}");
        Assert.AreEqual("https://sticks.cfb.wtf/ph-silver/016.dab72e6f0a94.webp", $"{Stickers.Find("ph-silver/016")!.Picture}");
        Assert.IsGreaterThan(100, EmojiList.All.Count());
        Assert.AreEqual("Red heart", EmojiList.Label("❤️"));
        Assert.IsTrue(EmojiList.Quick.All(emoji => EmojiList.All.Any(own => own.Id == emoji)));
    }

    [TestMethod]
    public void Sound_has_the_header_and_the_length()
    {
        var bytes = VoiceSound.Hum(new("voice:3", 2, [0.2, 1, 0.5]));
        Assert.HasCount(44 + 2 * VoiceSound.Rate, bytes);
        Assert.AreEqual("RIFF", System.Text.Encoding.ASCII.GetString(bytes, 0, 4));
    }

    [TestMethod]
    public void Recording_has_a_level_for_each_part()
    {
        var recording = new VoiceRecording();
        Assert.HasCount(1, recording.Waveform());
        recording.Add(new short[VoiceRecording.Rate / 2]);
        recording.Add(Enumerable.Repeat((short)8000, VoiceRecording.Rate / 2).ToArray());
        Assert.AreEqual(1, recording.Duration.TotalSeconds);
        Assert.HasCount(10, recording.Levels);
        Assert.AreEqual(0, recording.Levels[4]);
        Assert.IsGreaterThan(0.5, recording.Levels[5]);
        Assert.HasCount(48, recording.Waveform());
        Assert.HasCount(44 + 2 * VoiceRecording.Rate, recording.ToWav());
    }
}
