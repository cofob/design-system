using System.Net;
using Cofob.Gallery;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;
using SkiaSharp;
using Windows.UI;

namespace Cofob.DesignSystem.Tests;

/// <summary>Animated stickers and emoji without the network.</summary>
[TestClass]
public class StickerTests
{
    static readonly Uri mouse = new("https://sticks.cfb.wtf/mouse.tgs");
    static readonly Uri heart = new("https://sticks.cfb.wtf/2764.tgs");
    static readonly Uri missing = new("https://sticks.cfb.wtf/");

    readonly List<Uri> loaded = [];

    [TestInitialize]
    public void Start()
    {
        CfAnimatedStickers.Load = (address, token) =>
        {
            loaded.Add(address);
            return LocalStickers.Load(address, token);
        };
        CfAnimatedPicture.HasAnimations = true;
        CfAnimatedStickers.IsEnabled = true;
    }

    [TestCleanup]
    public void Stop()
    {
        CfAnimatedPicture.HasAnimations = false;
        CfAnimatedStickers.IsEnabled = true;
    }

    static async Task WaitFor(Func<bool> condition)
    {
        for (var attempt = 0; attempt < 100 && !condition(); attempt++) await Task.Delay(50);
        Assert.IsTrue(condition());
    }

    [TestMethod]
    public Task A_sticker_plays_until_the_setting_is_off() => Ui.Run(async app =>
    {
        var sticker = await app.Show(new CfAnimatedSticker { Source = mouse, HorizontalAlignment = HorizontalAlignment.Left });
        await WaitFor(() => sticker.FrameCount > 5);
        CfAnimatedStickers.IsEnabled = false;
        await Task.Delay(300);
        var count = sticker.FrameCount;
        await Task.Delay(300);
        Assert.AreEqual(count, sticker.FrameCount);
        Assert.IsNotNull(sticker.Bitmap);
        CfAnimatedStickers.IsEnabled = true;
        await WaitFor(() => sticker.FrameCount > count + 5);
        app.Root.Children.Clear();
        await Task.Delay(300);
        count = sticker.FrameCount;
        await Task.Delay(300);
        Assert.AreEqual(count, sticker.FrameCount);
    });

    [TestMethod]
    [DataRow(CfStickerPlayback.Static, true)]
    [DataRow(CfStickerPlayback.Auto, false)]
    public Task A_sticker_can_show_only_the_first_frame(CfStickerPlayback playback, bool hasAnimations) => Ui.Run(async app =>
    {
        CfAnimatedPicture.HasAnimations = hasAnimations;
        var sticker = await app.Show(new CfAnimatedSticker { Source = mouse, FirstFrameSource = heart, Playback = playback });
        await WaitFor(() => sticker.FrameCount > 0);
        await Task.Delay(300);
        Assert.AreEqual(1, sticker.FrameCount);
        // The animation is not necessary.
        CollectionAssert.AreEqual(new[] { heart }, loaded);
    });

    [TestMethod]
    public Task The_animation_replaces_a_missing_first_frame() => Ui.Run(async app =>
    {
        CfAnimatedPicture.HasAnimations = false;
        var sticker = await app.Show(new CfAnimatedSticker { Source = mouse, FirstFrameSource = missing });
        await WaitFor(() => sticker.FrameCount == 1);
        CollectionAssert.AreEqual(new[] { missing, mouse }, loaded);
    });

    [TestMethod]
    public Task The_placeholder_stays_without_a_file() => Ui.Run(async app =>
    {
        var placeholder = new Border();
        var sticker = await app.Show(new CfAnimatedSticker { Source = missing, Placeholder = placeholder });
        await WaitFor(() => loaded.Count == 1);
        await Ui.Settle();
        Assert.AreEqual(Visibility.Visible, ((Border)placeholder.Parent).Visibility);
        Assert.AreEqual(sticker.ActualWidth, placeholder.ActualWidth);
        sticker.Source = mouse;
        await WaitFor(() => ((Border)placeholder.Parent).Visibility == Visibility.Collapsed);
    });

    [TestMethod]
    public Task A_sticker_outside_the_visible_part_does_not_load() => Ui.Run(async app =>
    {
        var sticker = new CfAnimatedSticker { Source = mouse, Margin = new(0, 5000, 0, 0) };
        var view = await app.Show(new ScrollViewer { Width = 300, Height = 200, Content = sticker });
        await Task.Delay(300);
        Assert.IsEmpty(loaded);
        view.ChangeView(null, 5000, null, true);
        await WaitFor(() => sticker.FrameCount > 0);
    });

    [TestMethod]
    [DataRow(CfDensity.Compact)]
    [DataRow(CfDensity.Comfortable)]
    public Task The_size_follows_the_window_and_the_density(CfDensity density) => Ui.Run(async app =>
    {
        app.Theme.Density = density;
        var sticker = await app.Show(new CfAnimatedSticker { HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top });
        var side = Math.Clamp(sticker.XamlRoot.Size.Width * 0.32, 128, 160) * CfResources.Number(sticker, "CfDensityScale");
        Assert.AreEqual(side, sticker.ActualWidth, 1);
        Assert.AreEqual(side, sticker.ActualHeight, 1);
    });

    [TestMethod]
    public Task An_emoji_has_the_size_and_the_color_of_the_text() => Ui.Run(async app =>
    {
        CfAnimatedPicture.HasAnimations = false;
        var emoji = new CfAnimatedEmoji { Source = heart, IsRepainted = true };
        var text = new RichTextBlock { FontSize = 40, Foreground = new SolidColorBrush(Color.FromArgb(255, 10, 200, 30)) };
        text.Blocks.Add(new Paragraph { Inlines = { new Run { Text = "Thank you" }, new InlineUIContainer { Child = emoji } } });
        await app.Show(text);
        await WaitFor(() => emoji.FrameCount > 0);
        Assert.AreEqual(50, emoji.ActualWidth, 0.5);
        var pixels = new byte[emoji.Bitmap!.PixelBuffer.Length];
        using (var stream = System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions.AsStream(emoji.Bitmap.PixelBuffer)) stream.ReadExactly(pixels);
        var middle = (emoji.Bitmap.PixelHeight / 2 * emoji.Bitmap.PixelWidth + emoji.Bitmap.PixelWidth / 2) * 4;
        CollectionAssert.AreEqual(new byte[] { 30, 200, 10, 255 }, pixels[middle..(middle + 4)]);
        CollectionAssert.AreEqual(new byte[4], pixels[..4]);
    });

    [TestMethod]
    public Task Only_a_picture_with_a_name_is_there_for_assistive_technology() => Ui.Run(async app =>
    {
        var emoji = await app.Show(new CfAnimatedEmoji { Source = heart });
        var peer = FrameworkElementAutomationPeer.CreatePeerForElement(emoji);
        Assert.AreEqual(AutomationControlType.Image, peer.GetAutomationControlType());
        Assert.IsFalse(peer.IsControlElement());
        AutomationProperties.SetName(emoji, "heart");
        Assert.IsTrue(peer.IsControlElement());
        Assert.AreEqual("heart", peer.GetName());
    });

    [TestMethod]
    public Task A_switch_shows_and_changes_the_setting() => Ui.Run(async app =>
    {
        CfAnimatedStickers.IsEnabled = false;
        var (first, second) = (new ToggleSwitch(), new ToggleSwitch());
        CfAnimatedStickers.SetIsSwitch(first, true);
        CfAnimatedStickers.SetIsSwitch(second, true);
        await app.Show(new StackPanel { Children = { first, second } });
        Assert.IsFalse(first.IsOn);
        first.IsOn = true;
        Assert.IsTrue(CfAnimatedStickers.IsEnabled);
        Assert.IsTrue(second.IsOn);
        app.Root.Children.Clear();
        await Ui.Settle();
        CfAnimatedStickers.IsEnabled = false;
        // It is not in the window, so nothing keeps it in the memory.
        Assert.IsTrue(second.IsOn);
    });

    [TestMethod]
    public void The_reader_refuses_files_with_an_error()
    {
        foreach (var bytes in (byte[][])[[], [1, 2, 3], [0x1f, 0x8b, 0], [0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 0]])
        {
            Assert.ThrowsExactly<InvalidDataException>(() => StickerImage.Read(bytes));
        }
        var large = new MemoryStream();
        using (var packed = new System.IO.Compression.GZipStream(large, System.IO.Compression.CompressionLevel.Fastest)) packed.Write(new byte[17 * 1024 * 1024]);
        Assert.AreEqual("The sticker is too large.", Assert.ThrowsExactly<InvalidDataException>(() => StickerImage.Read(large.ToArray())).Message);
    }

    [TestMethod]
    public async Task The_reader_draws_each_frame_once()
    {
        using var picture = StickerImage.Read(await LocalStickers.Load(heart, default));
        using var pixels = new SKBitmap(new SKImageInfo(16, 8, SKColorType.Bgra8888, SKAlphaType.Premul));
        Assert.AreEqual(TimeSpan.FromSeconds(1), picture.Duration);
        Assert.IsTrue(picture.Draw(pixels, TimeSpan.Zero, null));
        Assert.IsFalse(picture.Draw(pixels, TimeSpan.FromSeconds(1), null));
        // The picture keeps its proportions, and is in the middle.
        Assert.AreEqual(0, pixels.GetPixel(2, 4).Alpha);
        Assert.AreEqual(255, pixels.GetPixel(8, 4).Alpha);
    }

    [TestMethod]
    public async Task The_loader_keeps_files_on_the_disk()
    {
        var folder = Path.Combine(Path.GetTempPath(), $"cofob-stickers-{Guid.NewGuid():N}");
        try
        {
            var server = new Server();
            var loader = new StickerLoader(folder, server);
            CollectionAssert.AreEqual(new byte[] { 1, 2, 3 }, await loader.LoadAsync(mouse, default));
            CollectionAssert.AreEqual(new byte[] { 1, 2, 3 }, await loader.LoadAsync(mouse, default));
            Assert.AreEqual(1, server.Count);
            Assert.HasCount(1, Directory.GetFiles(folder));
            await Assert.ThrowsExactlyAsync<HttpRequestException>(() => loader.LoadAsync(missing, default));
            await Assert.ThrowsExactlyAsync<HttpRequestException>(() => loader.LoadAsync(new("https://sticks.cfb.wtf/large"), default));
            await Assert.ThrowsExactlyAsync<ArgumentException>(() => loader.LoadAsync(new("http://sticks.cfb.wtf/mouse.tgs"), default));
            Assert.HasCount(1, Directory.GetFiles(folder));
        }
        finally
        {
            if (Directory.Exists(folder)) Directory.Delete(folder, true);
        }
    }

    sealed class Server : HttpMessageHandler
    {
        public int Count { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            Count++;
            return Task.FromResult(request.RequestUri!.AbsolutePath switch
            {
                "/" => new HttpResponseMessage(HttpStatusCode.NotFound),
                "/large" => new(HttpStatusCode.OK) { Content = new ByteArrayContent(new byte[StickerLoader.MaxFile + 1]) },
                _ => new(HttpStatusCode.OK) { Content = new ByteArrayContent([1, 2, 3]) },
            });
        }
    }
}
