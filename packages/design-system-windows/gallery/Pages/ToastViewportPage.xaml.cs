using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ToastViewportPage : GalleryPage
{
    public ToastViewportPage() => InitializeComponent();

    public CfToasts Uploads { get; } = new();

    public CfToasts Connection { get; } = new();

    public CfToasts TopLeft { get; } = new() { DefaultDuration = TimeSpan.Zero };

    public CfToasts TopRight { get; } = new() { DefaultDuration = TimeSpan.Zero };

    public CfToasts BottomLeft { get; } = new() { DefaultDuration = TimeSpan.Zero };

    public CfToasts BottomRight { get; } = new() { DefaultDuration = TimeSpan.Zero };

    protected override void Ready()
    {
        TopLeft.Show("Start of the top");
        TopRight.Show("End of the top");
        BottomLeft.Show("Start of the bottom");
        BottomRight.Show("End of the bottom");
        if (!App.IsSavingPictures) return;
        Uploads.DefaultDuration = TimeSpan.Zero;
        Upload(this, null);
        Check(this, null);
    }

    void Upload(object sender, RoutedEventArgs? args) => Uploads.Show("Upload finished", tone: CfTone.Success);

    void Check(object sender, RoutedEventArgs? args) =>
        Connection.Show(new CfToast { Title = "Connection lost", Tone = CfTone.Danger, Duration = TimeSpan.Zero });
}
