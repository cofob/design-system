using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class SwitchPage : GalleryPage
{
    public SwitchPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new ToggleSwitch { Header = "Off", MinWidth = 0 };
        yield return () => new ToggleSwitch { Header = "On", IsOn = true, MinWidth = 0 };
    }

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
