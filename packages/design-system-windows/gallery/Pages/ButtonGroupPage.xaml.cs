using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ButtonGroupPage : GalleryPage
{
    public ButtonGroupPage() => InitializeComponent();

    void SelectView(object sender, RoutedEventArgs e)
    {
        ListView.IsChecked = (object)ListView == sender;
        BoardView.IsChecked = (object)BoardView == sender;
    }
}
