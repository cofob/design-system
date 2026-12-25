using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class SwitchPage : GalleryPage
{
    public SwitchPage() => InitializeComponent();

    string Status(bool online) => online ? "Visible to your team" : "Hidden";

    async void Save(object sender, RoutedEventArgs e)
    {
        Published.IsEnabled = false;
        Published.Header = "Saving";
        await Task.Delay(1000);
        Published.Header = "Published";
        Published.IsEnabled = true;
    }
}
