using System.Runtime.InteropServices.WindowsRuntime;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.Graphics.Imaging;

namespace Cofob.Messenger.UI;

/// <summary>A picture of the window for the tests and the documentation. The material behind the window is not in it.</summary>
static class WindowPicture
{
    public static async Task Save(Window window, string path, int width, int height)
    {
        var root = (Grid)window.Content;
        // Windows makes the window not wider than the screen.
        (root.Width, root.Height, root.HorizontalAlignment, root.VerticalAlignment) = (width, height, HorizontalAlignment.Left, VerticalAlignment.Top);
        // The pictures of the messages load, and the thread goes to its place.
        await Task.Delay(2500);
        root.Background = new SolidColorBrush(root.ActualTheme == ElementTheme.Dark ? Microsoft.UI.ColorHelper.FromArgb(255, 9, 9, 11) : Microsoft.UI.Colors.White);
        await Task.Delay(100);
        var picture = new RenderTargetBitmap();
        await picture.RenderAsync(root);
        var pixels = (await picture.GetPixelsAsync()).ToArray();
        using var file = File.Create(path);
        var encoder = await BitmapEncoder.CreateAsync(BitmapEncoder.PngEncoderId, file.AsRandomAccessStream());
        encoder.SetPixelData(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied, (uint)picture.PixelWidth, (uint)picture.PixelHeight, 96, 96, pixels);
        await encoder.FlushAsync();
    }
}
