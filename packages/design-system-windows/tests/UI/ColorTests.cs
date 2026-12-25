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
        var errors = await Gallery.Run(
            [.. PageNames.All.Select(page => page.Name)], TimeSpan.FromMinutes(9),
            part => ["--background", "600", "--colors", Path.Combine(folder, $"{part}.txt")]);
        var differences = errors.Select(error => $"{error.Key}: {error.Value}").Concat(Directory.GetFiles(folder).SelectMany(File.ReadAllLines)).ToArray();
        Assert.IsEmpty(differences, string.Join('\n', differences.Take(20)));
    }
}
