using System.Text.Json;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem.Tests;

/// <summary>The player of recordings, with the real WebView2 of the computer.</summary>
[TestClass]
public class AsciinemaTests
{
    const string recording =
        """
        {"version":2,"width":60,"height":4}
        [0.1,"o","$ npm test\r\n"]
        [30,"o","214 tests passed\r\n"]
        """;

    [TestInitialize]
    public void Start() => CfFullScreen.ChangesWindow = false;

    static async Task Until(Func<bool> condition, string text, CfAsciinemaPlayer? player = null)
    {
        for (var wait = 0; !condition(); wait++)
        {
            if (player?.ErrorMessage is { } error) Assert.Fail($"{text}: {error}");
            Assert.IsLessThan(200, wait, text);
            await Task.Delay(100);
        }
    }

    [TestMethod]
    public Task It_plays_and_seeks() => Ui.Run(async app =>
    {
        var player = await app.Show(new CfAsciinemaPlayer { Width = 600, Label = "Tests", Recording = recording });
        Assert.AreEqual(CfAsciinemaPlayerStatus.Loading, player.Status);
        await Until(() => player.Status == CfAsciinemaPlayerStatus.Ready, "It loads", player);
        await Until(() => player.ActualHeight > 60, "The page tells its height");
        Assert.AreEqual(Visibility.Collapsed, player.Children.OfType<InfoBar>().Single().Visibility);
        Assert.AreEqual("Tests", AutomationProperties.GetName(player.View!));

        player.Play();
        await Until(() => player.IsPlaying, "It plays");
        player.Pause();
        await Until(() => !player.IsPlaying, "It stops");
        player.Play();
        await Until(() => player.IsPlaying, "It plays again");
        player.SeekToEnd();
        await Until(() => !player.IsPlaying, "It ends");
        app.Root.Children.Clear();
        await Ui.Settle();
        Assert.IsNull(player.View);
    });

    [TestMethod]
    public Task The_page_has_no_network() => Ui.Run(async app =>
    {
        var player = await app.Show(new CfAsciinemaPlayer { Width = 600, Recording = recording });
        await Until(() => player.Status == CfAsciinemaPlayerStatus.Ready, "It loads", player);
        var page = player.View!.CoreWebView2;
        await page.ExecuteScriptAsync("location.href = 'https://example.invalid/'; open('https://example.invalid/')");
        // The policy of the page or the answer of the player refuses each of them.
        await page.ExecuteScriptAsync(
            "fetch('/other').then((answer) => answer.status, () => 'refused').then((result) => window.result = `${result}`)");
        await Until(() => player.ActualHeight > 60, "The page is still there");
        var result = "null";
        for (var wait = 0; result == "null" && wait < 50; wait++)
        {
            await Task.Delay(100);
            result = await page.ExecuteScriptAsync("window.result ?? null");
        }
        Assert.IsTrue(result is "\"404\"" or "\"refused\"", result);
        Assert.AreEqual("https://cofob-asciinema.invalid/index.html", page.Source);
        Assert.IsFalse(page.Settings.AreDevToolsEnabled);
    });

    [TestMethod]
    public Task It_shows_an_error() => Ui.Run(async app =>
    {
        var clicks = 0;
        var player = new CfAsciinemaPlayer { ErrorTitle = "Unavailable", Load = _ => Task.FromException<string>(new IOException()) };
        await app.Show(player);
        await Until(() => player.Status == CfAsciinemaPlayerStatus.Failed, "The load fails");
        var message = player.Children.OfType<InfoBar>().Single();
        Assert.AreEqual("Unavailable", message.Title);
        StringAssert.Contains(player.ErrorMessage, nameof(IOException));
        Assert.IsNull(message.Content);
        player.FallbackClick += (_, _) => clicks++;
        Ui.Click((HyperlinkButton)message.Content);
        Assert.AreEqual(1, clicks);
        // A new recording starts again.
        player.Load = null;
        player.Recording = recording;
        Assert.AreEqual(CfAsciinemaPlayerStatus.Loading, player.Status);
        await Until(() => player.Status == CfAsciinemaPlayerStatus.Ready, "The next recording loads", player);
    });

    [TestMethod]
    public void Only_its_files_exist()
    {
        foreach (var name in (string[])["index.html", "player.js", "player.css", "recording"])
        {
            var file = CfAsciinemaPlayer.File($"https://cofob-asciinema.invalid/{name}", recording);
            Assert.IsNotNull(file, name);
            Assert.IsGreaterThan(50, file.Value.Content.Length);
        }
        Assert.IsNull(CfAsciinemaPlayer.File("https://cofob-asciinema.invalid/../index.html", recording));
        Assert.IsNull(CfAsciinemaPlayer.File("https://example.com/index.html", recording));
        Assert.IsNull(CfAsciinemaPlayer.File("file:///C:/index.html", recording));
    }

    [TestMethod]
    public void The_page_gets_the_options()
    {
        var options = new CfAsciinemaOptions
        {
            Loops = 0, Speed = 2, IdleTimeLimit = TimeSpan.FromSeconds(1.5), HasControls = false,
            Markers = new CfAsciinemaMarker[] { new(TimeSpan.FromSeconds(3), "Tests") },
        };
        using var message = JsonDocument.Parse(options.Message("Checks", new() { ["theme"] = "dark" }));
        Assert.AreEqual("Checks", message.RootElement.GetProperty("label").GetString());
        Assert.AreEqual("dark", message.RootElement.GetProperty("style").GetProperty("theme").GetString());
        Assert.AreEqual(
            """{"autoPlay":false,"loop":true,"startAt":0,"speed":2,"controls":false,"markers":[[3,"Tests"]],"pauseOnMarkers":false,"idleTimeLimit":1.5}""",
            message.RootElement.GetProperty("options").GetRawText());
    }
}
