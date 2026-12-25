using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Media.Imaging;

namespace Cofob.Gallery.Pages;

public sealed partial class PostCardPage : GalleryPage
{
    public PostCardPage() => InitializeComponent();

    public CfPost Photos { get; } = new()
    {
        Title = "Photos from Lake Bled",
        Published = "19 July 2026",
        Updated = "21 July 2026",
        ReadingTime = "4 min read",
        Tags = new[] { "travel", "photos" },
        Image = new BitmapImage(new("ms-appx:///Assets/lake.png")),
    };
}
