using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class RadioPage : GalleryPage
{
    public RadioPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new RadioButton { Content = "Off" };
        yield return () => new RadioButton { Content = "On", IsChecked = true };
    }

    void ShowView(object sender, RoutedEventArgs e)
    {
        if (Shown is not null) Shown.Text = $"View: {((RadioButton)sender).Content}";
    }
}
