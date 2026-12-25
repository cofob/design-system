using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class LinkPage : GalleryPage
{
    public LinkPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new HyperlinkButton { Content = "Projects" };
        yield return () => new HyperlinkButton { Content = "Projects", IsQuiet = true };
    }
}
