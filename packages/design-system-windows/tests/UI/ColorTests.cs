using System.Diagnostics;
using Cofob.Gallery;

namespace Cofob.DesignSystem.UITests;

/// <summary>All controls of the gallery follow a change of the color mode, also the elements that they make in code.</summary>
[TestClass]
public class ColorTests
{
    [TestMethod]
    [Timeout(600_000)]
    public async Task Pages_follow_the_color_mode()
    {
        var folder = Directory.CreateDirectory(Path.Combine(AppContext.BaseDirectory, "colors")).FullName;
        foreach (var old in Directory.GetFiles(folder)) File.Delete(old);
        var parts = PageNames.All.Select((page, index) => (page.Name, Part: index % 3)).GroupBy(page => page.Part, page => page.Name).ToArray();
        Process[] galleries =
        [
            .. parts.Select(part => Gallery.Start(
                "--background", "600", "--colors", Path.Combine(folder, $"{part.Key}.txt"), "--page", string.Join(',', part))),
        ];
        using var limit = new CancellationTokenSource(TimeSpan.FromMinutes(9));
        try
        {
            await Task.WhenAll(galleries.Select(gallery => gallery.WaitForExitAsync(limit.Token)));
        }
        finally
        {
            foreach (var gallery in galleries.Where(gallery => !gallery.HasExited)) gallery.Kill();
        }
        var files = Directory.GetFiles(folder);
        Assert.HasCount(parts.Length, files);
        var differences = files.SelectMany(File.ReadAllLines).ToArray();
        Assert.IsEmpty(differences, string.Join('\n', differences.Take(20)));
        Assert.IsTrue(galleries.All(gallery => gallery.ExitCode == 0));
    }
}
