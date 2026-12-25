using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class MenuBarPage : GalleryPage
{
    public MenuBarPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States() => (Func<Control>[])[() => new MenuBarItem { Title = "File" }];
}
