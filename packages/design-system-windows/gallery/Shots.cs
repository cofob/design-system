using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.Graphics.Imaging;
using Windows.Storage.Streams;

namespace Cofob.Gallery;

/// <summary>Saves pictures with names such as switch.cofob.light.png and switch.cofob.light.dense.png.</summary>
static class Shots
{
    public static async Task Save(MainWindow window, CfTheme theme, string folder, string? page)
    {
        CfButtonContent.AnimationsEnabled = false;
        foreach (var (name, _) in Components.All)
        {
            if (page is not null && page != name) continue;
            foreach (var style in Enum.GetValues<CfStyle>())
            {
                foreach (var color in (CfColorMode[])[CfColorMode.Light, CfColorMode.Dark])
                {
                    theme.Style = style;
                    theme.ColorMode = color;
                    foreach (var density in Enum.GetValues<CfDensity>())
                    {
                        // One color is enough to check the sizes.
                        if (density != CfDensity.Compact && color == CfColorMode.Dark) continue;
                        theme.Density = density;
                        window.Open(name);
                        await Settle();
                        var suffix = density == CfDensity.Compact ? "" : $".{density}";
                        await Render(window, Path.Combine(folder, $"{FileName(name)}.{style}.{color}{suffix}.png".ToLowerInvariant()));
                    }
                }
            }
        }
    }

    /// <summary>TextField becomes text-field, as in the web pictures.</summary>
    static string FileName(string name) =>
        string.Concat(name.Select((letter, index) => index > 0 && char.IsUpper(letter) ? $"-{letter}" : $"{letter}"));

    /// <summary>Waits until the fonts are loaded and the short transitions are over.</summary>
    static Task Settle() => Task.Delay(600);

    static async Task Render(MainWindow window, string path)
    {
        var panel = window.Page.Panel;
        panel.Background = new SolidColorBrush(
            panel.ActualTheme == Microsoft.UI.Xaml.ElementTheme.Dark ? Windows.UI.Color.FromArgb(255, 9, 9, 11) : Microsoft.UI.Colors.White);
        await Task.Delay(50);
        var bitmap = new RenderTargetBitmap();
        await bitmap.RenderAsync(panel);
        var pixels = await bitmap.GetPixelsAsync();
        var bytes = new byte[pixels.Length];
        using (var reader = DataReader.FromBuffer(pixels)) reader.ReadBytes(bytes);
        using var file = File.Create(path);
        var encoder = await BitmapEncoder.CreateAsync(BitmapEncoder.PngEncoderId, file.AsRandomAccessStream());
        encoder.SetPixelData(
            BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied, (uint)bitmap.PixelWidth, (uint)bitmap.PixelHeight, 96, 96, bytes);
        await encoder.FlushAsync();
    }
}
