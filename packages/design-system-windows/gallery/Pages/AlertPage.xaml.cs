using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class AlertPage : GalleryPage
{
    public AlertPage() => InitializeComponent();

    void AddDomain(object sender, RoutedEventArgs args) => Invalid.IsOpen = Domain.Text.Length == 0;

    void ShowDomain(object sender, RoutedEventArgs args) => Domain.Focus(FocusState.Programmatic);
}
