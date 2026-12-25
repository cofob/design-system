using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ButtonPage : GalleryPage
{
    public ButtonPage() => InitializeComponent();

    async void Publish(object sender, RoutedEventArgs e)
    {
        PublishButton.IsLoading = true;
        await Task.Delay(2000);
        PublishButton.IsLoading = false;
    }
}
