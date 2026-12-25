using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;

namespace Cofob.Gallery.Pages;

public sealed partial class MediaGridPage : GalleryPage
{
    public MediaGridPage() => InitializeComponent();

    void Open(object sender, RoutedEventArgs args) => Opened.Text = $"Opened: {AutomationProperties.GetName((UIElement)sender)}";
}
