using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class SpinnerPage : GalleryPage
{
    public SpinnerPage() => InitializeComponent();

    async void Refresh(object sender, RoutedEventArgs e)
    {
        (Spinner.Visibility, Total.Visibility) = (Visibility.Visible, Visibility.Collapsed);
        await Task.Delay(2000);
        (Spinner.Visibility, Total.Visibility) = (Visibility.Collapsed, Visibility.Visible);
    }
}
