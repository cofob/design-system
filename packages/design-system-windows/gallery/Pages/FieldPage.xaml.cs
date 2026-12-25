using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class FieldPage : GalleryPage
{
    public FieldPage() => InitializeComponent();

    void SelectLink(object sender, RoutedEventArgs e)
    {
        Link.Focus(FocusState.Programmatic);
        Link.SelectAll();
    }
}
