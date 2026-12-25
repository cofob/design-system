using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class TextareaPage : GalleryPage
{
    public TextareaPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new TextBox { Text = "Text", Width = 120, Rows = 2 };
    }

    protected override void Ready() => Count(Recipients, null);

    void Count(object sender, TextChangedEventArgs? e) =>
        Total.Text = $"Recipients: {Recipients.Text.Split('\r', StringSplitOptions.RemoveEmptyEntries).Length}";
}
