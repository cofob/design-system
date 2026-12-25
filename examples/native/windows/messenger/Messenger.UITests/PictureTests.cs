using Windows.Graphics.Imaging;

namespace Cofob.Messenger.UITests;

/// <summary>
/// Compares pictures of the window with the folder Baselines. Another computer draws the text in another way, so the pictures are
/// from the GitHub runner. The new ones are in the folder CF_SHOTS.
/// </summary>
[TestClass]
public class PictureTests
{
    static readonly string folder = Directory.CreateDirectory(Environment.GetEnvironmentVariable("CF_SHOTS") ?? Path.Combine(AppContext.BaseDirectory, "shots")).FullName;
    static readonly string baselines = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../Baselines"));

    [TestMethod]
    [Timeout(120_000)]
    [DataRow("Light")]
    [DataRow("Dark")]
    public async Task Window_did_not_change(string theme)
    {
        var name = $"messenger.{theme.ToLowerInvariant()}.png";
        var path = Path.Combine(folder, name);
        // This chat has no stickers, which come from the network.
        await MessengerApp.SavePicture(path, "--chat", "ada", "--theme", theme, "--size", "1280x800");
        var after = await Read(path);
        Assert.IsTrue(after.Pixels.Chunk(4).Any(pixel => !pixel.SequenceEqual(after.Pixels[..4])), "The picture is empty.");
        if (!File.Exists(Path.Combine(baselines, name))) Assert.Inconclusive($"There is no picture {name} in Baselines.");
        var before = await Read(Path.Combine(baselines, name));
        Assert.AreEqual((before.Width, before.Height), (after.Width, after.Height), "size");
        var different = Enumerable.Range(0, before.Pixels.Length).Where(index => Math.Abs(before.Pixels[index] - after.Pixels[index]) > 16).Select(index => index / 4).Distinct().Count();
        Assert.IsLessThanOrEqualTo(0.0005, different / (before.Pixels.Length / 4.0), $"{different} pixels are different.");
    }

    static async Task<(uint Width, uint Height, byte[] Pixels)> Read(string path)
    {
        using var file = File.OpenRead(path);
        var decoder = await BitmapDecoder.CreateAsync(file.AsRandomAccessStream());
        var data = await decoder.GetPixelDataAsync(
            BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied, new(), ExifOrientationMode.IgnoreExifOrientation, ColorManagementMode.DoNotColorManage);
        return (decoder.PixelWidth, decoder.PixelHeight, data.DetachPixelData());
    }
}
