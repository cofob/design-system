using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class SkeletonPage : GalleryPage
{
    public SkeletonPage() => InitializeComponent();

    async void Load(object sender, RoutedEventArgs args)
    {
        (Sync.Visibility, Place.Visibility) = (Visibility.Collapsed, Visibility.Visible);
        await Task.Delay(2000);
        (Sync.Visibility, Place.Visibility) = (Visibility.Visible, Visibility.Collapsed);
    }
}
