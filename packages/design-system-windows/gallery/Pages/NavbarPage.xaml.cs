namespace Cofob.Gallery.Pages;

public sealed partial class NavbarPage : GalleryPage
{
    public NavbarPage() => InitializeComponent();

    string State(bool isOpen) => isOpen ? "open" : "closed";
}
