using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class IconButtonPage : GalleryPage
{
    public IconButtonPage() => InitializeComponent();

    async void Refresh(object sender, RoutedEventArgs e)
    {
        RefreshButton.IsLoading = true;
        await Task.Delay(2000);
        RefreshButton.IsLoading = false;
    }

    public override IEnumerable<Func<Control>> States()
    {
        foreach (var variant in (CfVariant[])[CfVariant.Primary, CfVariant.Secondary, CfVariant.Ghost, CfVariant.Danger])
        {
            yield return () => new Button { Content = new FontIcon { Glyph = "\uE710" }, IsIconOnly = true, Variant = variant };
        }
    }
}
