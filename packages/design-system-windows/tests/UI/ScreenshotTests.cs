using System.Runtime.InteropServices.WindowsRuntime;
using Windows.Graphics.Imaging;

namespace Cofob.DesignSystem.UITests;

/// <summary>
/// Compares the pictures of the gallery with the folder Baselines. The baselines come from the GitHub runner, because
/// another computer draws text in another way. CF_BASELINES sets another folder. CF_UPDATE=1 replaces the baselines.
/// CF_SHOTS sets the folder for the new pictures.
/// </summary>
[TestClass]
public class ScreenshotTests
{
    /// <summary>
    /// The part of the pixels in which a channel can differ by more than Levels. The values are the largest difference
    /// between the runner and another computer. The first one finds a weak color change on a large surface.
    /// </summary>
    static readonly (int Levels, double Share)[] limits = [(4, 0.0014), (16, 0.00025)];

    static readonly string baselines = Environment.GetEnvironmentVariable("CF_BASELINES")
        ?? Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../Baselines"));

    static readonly string shots = Environment.GetEnvironmentVariable("CF_SHOTS")
        ?? Path.Combine(AppContext.BaseDirectory, "shots");

    [ClassInitialize]
    public static async Task TakeScreenshots(TestContext _)
    {
        if (Directory.Exists(shots)) foreach (var old in Directory.GetFiles(shots, "*.png")) File.Delete(old);
        Directory.CreateDirectory(shots);
        using var gallery = Gallery.Start("--shots", shots);
        try
        {
            await gallery.WaitForExitAsync(new CancellationTokenSource(TimeSpan.FromMinutes(3)).Token);
        }
        finally
        {
            if (!gallery.HasExited) gallery.Kill();
        }
        var error = Path.Combine(shots, "error.txt");
        Assert.AreEqual(0, gallery.ExitCode, File.Exists(error) ? File.ReadAllText(error) : "The gallery stopped.");
    }

    public static IEnumerable<object[]> Names =>
        from page in (string[])["button", "text-field", "switch"]
        from style in (string[])["cofob", "system"]
        from theme in (string[])["light", "dark", "light.comfortable", "light.dense"]
        select new object[] { $"{page}.{style}.{theme}.png" };

    [TestMethod]
    [DynamicData(nameof(Names))]
    public async Task Picture_did_not_change(string name)
    {
        var actual = Path.Combine(shots, name);
        var expected = Path.Combine(baselines, name);
        Assert.IsTrue(File.Exists(actual), actual);
        if (Environment.GetEnvironmentVariable("CF_UPDATE") == "1")
        {
            Directory.CreateDirectory(baselines);
            File.Copy(actual, expected, true);
            return;
        }
        if (!File.Exists(expected)) Assert.Inconclusive($"There is no baseline {expected}.");

        var (before, after) = (await Read(expected), await Read(actual));
        Assert.AreEqual((before.Width, before.Height), (after.Width, after.Height), "size");
        foreach (var (levels, allowed) in limits)
        {
            var different = 0;
            for (var index = 0; index < before.Pixels.Length; index += 4)
            {
                if (Enumerable.Range(index, 3).Any(i => Math.Abs(before.Pixels[i] - after.Pixels[i]) > levels)) different++;
            }
            var share = different / (before.Pixels.Length / 4.0);
            Assert.IsLessThanOrEqualTo(allowed, share, $"{different} pixels differ by more than {levels} levels.");
        }
    }

    static async Task<(uint Width, uint Height, byte[] Pixels)> Read(string path)
    {
        using var file = File.OpenRead(path);
        var decoder = await BitmapDecoder.CreateAsync(file.AsRandomAccessStream());
        var data = await decoder.GetPixelDataAsync(
            BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied, new(),
            ExifOrientationMode.IgnoreExifOrientation, ColorManagementMode.DoNotColorManage);
        return (decoder.PixelWidth, decoder.PixelHeight, data.DetachPixelData());
    }
}
