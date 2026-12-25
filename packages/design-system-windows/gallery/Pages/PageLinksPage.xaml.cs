using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class PageLinksPage : GalleryPage
{
    public PageLinksPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CfPageLink { Content = "Backups" };
    }
}
