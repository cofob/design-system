using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class ButtonPage : GalleryPage
{
    public ButtonPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States() =>
        Enum.GetValues<CfVariant>().Select(variant => (Func<Control>)(() => new Button { Content = "Publish", Variant = variant }));

    async void Publish(object sender, RoutedEventArgs e)
    {
        PublishButton.IsLoading = true;
        await Task.Delay(2000);
        PublishButton.IsLoading = false;
    }
}
