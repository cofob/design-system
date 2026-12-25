using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class PasswordInputPage : GalleryPage
{
    public PasswordInputPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new PasswordBox { Password = "example", Width = 120 };
    }

    void Check(object sender, RoutedEventArgs e) => Result.Text = Passphrase.Password.Length < 12 ? "Too short" : "Long enough";
}
