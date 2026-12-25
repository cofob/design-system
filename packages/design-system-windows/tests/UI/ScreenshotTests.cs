using System.Runtime.InteropServices.WindowsRuntime;
using Cofob.Gallery;
using Windows.Graphics.Imaging;

namespace Cofob.DesignSystem.UITests;

/// <summary>
/// Compares the pictures of the gallery with the folder Baselines. The baselines come from the GitHub runner, because
/// another computer draws text in another way. So the comparison runs only there, or with CF_BASELINES, which sets another
/// folder. CF_UPDATE=1 replaces the baselines.
/// CF_SHOTS sets the folder for the new pictures. Its folder baselines gets the pictures that belong in Baselines.
/// </summary>
[TestClass]
public class ScreenshotTests
{
    /// <summary>
    /// The part of the pixels in which a channel can differ by more than Levels. The values are the largest difference
    /// between the runner and another computer. The first one finds a weak color change on a large surface.
    /// </summary>
    static readonly (int Levels, double Share)[] limits = [(4, 0.0014), (16, 0.00025)];

    static readonly bool isCompared = Environment.GetEnvironmentVariable("GITHUB_ACTIONS") == "true"
        || Environment.GetEnvironmentVariable("CF_BASELINES") is not null;

    static readonly string baselines = Environment.GetEnvironmentVariable("CF_BASELINES")
        ?? Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../Baselines"));

    /// <summary>The folder of the new pictures.</summary>
    internal static string Folder { get; } = Environment.GetEnvironmentVariable("CF_SHOTS")
        ?? Path.Combine(AppContext.BaseDirectory, "shots");

    [ClassInitialize]
    public static async Task TakeScreenshots(TestContext _)
    {
        if (Directory.Exists(Folder)) foreach (var old in Directory.GetFiles(Folder, "*", SearchOption.AllDirectories)) File.Delete(old);
        Directory.CreateDirectory(Folder);
        errors = await Gallery.Run([.. PageNames.All.Select(page => page.Name)], TimeSpan.FromMinutes(15), _ => ["--shots", Folder]);
        if (errors.Count > 0) File.WriteAllLines(Path.Combine(Folder, "errors.txt"), errors.Select(error => $"{error.Key}: {error.Value}"));
        var next = Directory.CreateDirectory(Path.Combine(Folder, "baselines")).FullName;
        foreach (var name in stored.Where(name => File.Exists(Path.Combine(Folder, name)))) File.Copy(Path.Combine(Folder, name), Path.Combine(next, name), true);
    }

    static Dictionary<string, string> errors = [];

    static readonly Dictionary<string, string> pages = PageNames.All
        .SelectMany(page => page.Pictures.Select(picture => (picture, page.Name))).ToDictionary(pair => pair.picture, pair => pair.Name);

    /// <summary>The path of a new picture. A page with an error does not have all of them.</summary>
    static string Shot(string name)
    {
        var path = Path.Combine(Folder, name);
        if (!File.Exists(path)) Assert.Fail(errors.GetValueOrDefault(pages[name], "The gallery did not save the picture."));
        return path;
    }

    static readonly HashSet<string> stored = [.. PageNames.All.SelectMany(page => page.Baselines)];

    public static IEnumerable<object[]> Names =>
        from page in PageNames.All from picture in page.Pictures select new object[] { picture };

    public static IEnumerable<object[]> StoredNames => stored.Select(name => new object[] { name });

    [TestMethod]
    [DynamicData(nameof(Names))]
    public async Task Picture_is_not_empty(string name)
    {
        var picture = await Read(Shot(name));
        Assert.IsTrue(picture.Pixels.Chunk(4).Any(pixel => !pixel.SequenceEqual(picture.Pixels[..4])), "The picture is empty.");
    }

    [TestMethod]
    [DynamicData(nameof(StoredNames))]
    public Task Picture_did_not_change(string name) => Compare(Shot(name));

    /// <summary>Compares a new picture with the baseline of the same name.</summary>
    internal static async Task Compare(string actual)
    {
        var name = Path.GetFileName(actual);
        var expected = Path.Combine(baselines, name);
        if (Environment.GetEnvironmentVariable("CF_UPDATE") == "1")
        {
            Directory.CreateDirectory(baselines);
            File.Copy(actual, expected, true);
            return;
        }
        if (!isCompared) Assert.Inconclusive("Only the GitHub runner compares with the baselines.");
        if (!File.Exists(expected)) Assert.Inconclusive($"There is no baseline {expected}.");

        var before = await Read(expected);
        var after = await Read(actual);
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
