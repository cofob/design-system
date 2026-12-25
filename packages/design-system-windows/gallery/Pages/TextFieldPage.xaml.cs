using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class TextFieldPage : GalleryPage
{
    public TextFieldPage() => InitializeComponent();

    void Confirm(object sender, RoutedEventArgs e) =>
        Code.Error = Code.Text == "" ? "Enter the code from the email." : "";
}
