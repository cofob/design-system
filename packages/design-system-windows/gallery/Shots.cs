using System.Runtime.InteropServices.WindowsRuntime;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.Graphics.Imaging;

namespace Cofob.Gallery;

/// <summary>Saves the pictures of the pages.</summary>
static class Shots
{
    static readonly Windows.UI.Color dark = Windows.UI.Color.FromArgb(255, 9, 9, 11);

    public static async Task Save(MainWindow window, CfTheme theme, string folder, string? page)
    {
        CfRing.AnimationsEnabled = false;
        foreach (var names in PageNames.All.Where(names => page is null || page.Split(',').Contains(names.Name)))
        {
            foreach (var picture in names.Pictures)
            {
                var parts = picture.Split('.');
                window.ClosePage();
                theme.Style = Enum.Parse<CfStyle>(parts[1], true);
                theme.ColorMode = parts[2] == "dark" ? CfColorMode.Dark : CfColorMode.Light;
                theme.Density = parts.Length > 4 ? Enum.Parse<CfDensity>(parts[3], true) : CfDensity.Compact;
                window.Open(names.Name);
                window.Page.Panel.FlowDirection = parts[2] == "rtl" ? FlowDirection.RightToLeft : FlowDirection.LeftToRight;
                var path = Path.Combine(folder, picture);
                if (parts[2] == "states")
                {
                    await SaveStates(window, path);
                }
                else
                {
                    await Settle();
                    var panel = window.Page.Panel;
                    panel.Background = new SolidColorBrush(theme.ColorMode == CfColorMode.Dark ? dark : Microsoft.UI.Colors.White);
                    await Task.Delay(50);
                    await Write(path, [await Render(panel)]);
                }
            }
        }
    }

    /// <summary>Waits until the fonts are loaded and the short transitions are over.</summary>
    static Task Settle() => Task.Delay(450);

    /// <summary>
    /// A row for each control: normal, under the pointer, pressed, and with the keyboard focus, in light and dark.
    /// The states are set in code, so no input goes to the desktop.
    /// </summary>
    static async Task SaveStates(MainWindow window, string path)
    {
        var rows = new List<RenderTargetBitmap>();
        foreach (var create in window.Page.States())
        {
            Control[] controls = [.. Enumerable.Range(0, 8).Select(_ => create())];
            var row = new Grid { Width = 1160 };
            for (var index = 0; index < controls.Length; index++)
            {
                row.ColumnDefinitions.Add(new());
                var cell = new Border
                {
                    RequestedTheme = index < 4 ? ElementTheme.Light : ElementTheme.Dark,
                    Background = new SolidColorBrush(index < 4 ? Microsoft.UI.Colors.White : dark),
                    Padding = new(10),
                    Child = controls[index],
                };
                controls[index].HorizontalAlignment = HorizontalAlignment.Center;
                Grid.SetColumn(cell, index);
                row.Children.Add(cell);
            }
            window.Page.Panel.Children.Clear();
            window.Page.Panel.Children.Add(row);
            await Settle();
            foreach (var first in (int[])[0, 4])
            {
                VisualStateManager.GoToState(controls[first + 1], "PointerOver", false);
                VisualStateManager.GoToState(controls[first + 2], "Pressed", false);
                VisualStateManager.GoToState(controls[first + 3], "Focused", false);
                // The frame of a field shows its focus itself.
                if (!HasFrame(controls[first + 3])) FocusRing.Show(controls[first + 3]);
            }
            await Settle();
            rows.Add(await Render(row));
        }
        await Write(path, rows);
    }

    static bool HasFrame(DependencyObject element) => element is CfFieldFrame
        || Enumerable.Range(0, VisualTreeHelper.GetChildrenCount(element)).Any(index => HasFrame(VisualTreeHelper.GetChild(element, index)));

    static async Task<RenderTargetBitmap> Render(UIElement element)
    {
        var bitmap = new RenderTargetBitmap();
        await bitmap.RenderAsync(element);
        return bitmap;
    }

    /// <summary>Writes pictures with the same width under each other.</summary>
    static async Task Write(string path, List<RenderTargetBitmap> rows)
    {
        var bytes = new List<byte>();
        foreach (var row in rows) bytes.AddRange((await row.GetPixelsAsync()).ToArray());
        using var file = File.Create(path);
        var encoder = await BitmapEncoder.CreateAsync(BitmapEncoder.PngEncoderId, file.AsRandomAccessStream());
        encoder.SetPixelData(
            BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied,
            (uint)rows[0].PixelWidth, (uint)rows.Sum(row => row.PixelHeight), 96, 96, [.. bytes]);
        await encoder.FlushAsync();
    }
}
