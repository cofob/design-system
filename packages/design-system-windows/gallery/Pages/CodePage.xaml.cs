using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class CodePage : GalleryPage
{
    public CodePage() => InitializeComponent();

    int copied;

    void OnStateChanged(object? sender, CfCopyState state)
    {
        if (state == CfCopyState.Copied) Count.Text = $"Copied: {++copied}";
    }

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new Button { Style = (Style)Application.Current.Resources["CfCodeButtonStyle"], Content = new FontIcon { Glyph = "\uE8C8", FontSize = 13 }, Width = 24, Height = 24 };
    }
}
