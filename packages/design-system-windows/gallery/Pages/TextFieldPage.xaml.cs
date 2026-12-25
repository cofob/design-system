using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class TextFieldPage : GalleryPage
{
    public TextFieldPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new TextBox { Text = "cofob", Width = 120 };
        yield return () => new TextBox { Text = "cofob", Width = 120, Error = "Enter a URL." };
    }

    void Confirm(object sender, RoutedEventArgs e) =>
        Code.Error = Code.Text == "" ? "Enter the code from the email." : "";
}
