using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class DisclosurePage : GalleryPage
{
    public DisclosurePage() => InitializeComponent();

    void Switch(object sender, RoutedEventArgs args) => Log.IsExpanded = !Log.IsExpanded;

    void Opened(Expander sender, ExpanderExpandingEventArgs args) => Toggle.Content = "Hide log";

    void Closed(Expander sender, ExpanderCollapsedEventArgs args) => Toggle.Content = "Show log";
}
