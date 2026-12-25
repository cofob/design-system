using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class SplitterPage : GalleryPage
{
    public SplitterPage() => InitializeComponent();

    void Save(object? sender, EventArgs args) => Saved.Text = $"Saved: {Outline.Size}";

    void Reset(object sender, RoutedEventArgs args) => Chats.Size = Profile.Size = new CfLength(160);
}
