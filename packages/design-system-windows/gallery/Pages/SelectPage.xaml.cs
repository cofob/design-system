using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class SelectPage : GalleryPage
{
    public SelectPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new ComboBox { Items = { "Europe" }, SelectedIndex = 0, Width = 120 };
    }

    public override Action[] Popups() => [() => Font.IsDropDownOpen = true];
}
