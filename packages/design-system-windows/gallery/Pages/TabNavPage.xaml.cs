using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class TabNavPage : GalleryPage
{
    public TabNavPage()
    {
        InitializeComponent();
        // A picture has the items at their places without the scrolling.
        if (!App.IsSavingPictures) Cf.ShowSelectedItem(Account);
    }
}
