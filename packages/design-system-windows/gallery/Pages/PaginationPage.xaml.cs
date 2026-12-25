using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class PaginationPage : GalleryPage
{
    public PaginationPage() => InitializeComponent();

    IList<string> Years => new[] { "2026", "2025", "2024" };

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CfNavLink { Content = "2", Style = (Style)Application.Current.Resources["CfPageStyle"] };
        yield return () => new CfNavLink { Content = "2", IsCurrent = true, Style = (Style)Application.Current.Resources["CfPageStyle"] };
    }
}
