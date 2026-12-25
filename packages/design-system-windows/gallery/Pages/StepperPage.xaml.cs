namespace Cofob.Gallery.Pages;

public sealed partial class StepperPage : GalleryPage
{
    public StepperPage() => InitializeComponent();

    string NameOf(int step) => ((string[])["address", "payment", "confirm"])[step];
}
