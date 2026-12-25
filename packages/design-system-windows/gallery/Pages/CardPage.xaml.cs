using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class CardPage : GalleryPage
{
    public CardPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new Button { Content = "Reports", Style = (Style)Application.Current.Resources["CfCardButtonStyle"] };
    }
}
