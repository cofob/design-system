using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Imaging;
using System.Runtime.InteropServices.WindowsRuntime;

namespace Cofob.Gallery.Pages;

public sealed partial class FileUploadPage : GalleryPage
{
    public FileUploadPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CfDropZone { Content = "Choose files", Width = 130 };
    }

    protected override void Ready()
    {
        Recordings.RetryRequested += (_, file) =>
        {
            file.Error = "";
            file.Progress = 10;
        };
        Recordings.Files =
        [
            new() { Name = "interview.mp3", Size = 7, Progress = 60 },
            new() { Name = "notes.txt", Size = 7, Progress = 100 },
            new() { Name = "video.mp4", Size = 7, Error = "The connection was lost." },
        ];
        var logo = new WriteableBitmap(1, 1);
        byte[] blue = [0xe9, 0xa5, 0x0e, 0xff];
        blue.CopyTo(logo.PixelBuffer);
        Images.Files = [new() { Name = "logo.svg", Size = 114, Thumbnail = logo }];
        Contract.Files = [new() { Name = "contract.txt", Size = 8 }];
    }

    void Count(object? sender, EventArgs e) => Total?.Text = $"Files: {Logs.Files.Count}";
}
