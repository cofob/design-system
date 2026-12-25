namespace Cofob.Gallery.Pages;

public sealed partial class AnimatedStickerTogglePage : GalleryPage
{
    public AnimatedStickerTogglePage() => InitializeComponent();

    string Status(bool isOn) => isOn ? "On" : "Off";
}
