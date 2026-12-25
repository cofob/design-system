using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class TabsPage : GalleryPage
{
    public TabsPage() => InitializeComponent();

    string[] Contacts => ["Ada", "Grace", "Linus", "Margaret", "Tim"];

    string NameOf(int tab) => tab == 0 ? "day" : "week";

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CfTab { Header = "Logs" };
        yield return () => new CfTab { Header = "Logs", IsChecked = true };
    }
}
