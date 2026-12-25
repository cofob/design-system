namespace Cofob.Gallery.Pages;

public sealed partial class BreadcrumbsPage : GalleryPage
{
    public BreadcrumbsPage() => InitializeComponent();

    string[] Path => ["Home", "Guides", "Keyboard navigation"];

    string[] Folders => ["Files", "Photos"];
}
