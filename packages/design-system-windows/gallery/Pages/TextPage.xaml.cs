namespace Cofob.Gallery.Pages;

public sealed partial class TextPage : GalleryPage
{
    public TextPage() => InitializeComponent();

    string Summary =>
        "The new version starts faster, keeps the scroll position, and shows the date of each change. "
        + "It also reads old configuration files, so you do not have to change them. Restart the server after the update.";
}
