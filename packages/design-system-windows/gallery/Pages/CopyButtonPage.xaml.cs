using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class CopyButtonPage : GalleryPage
{
    public CopyButtonPage() => InitializeComponent();

    void OnStateChanged(object? sender, CfCopyState state) => CopyStateText.Text = $"State: {state}";
}
