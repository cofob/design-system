using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Imaging;

namespace Cofob.Gallery.Pages;

public sealed partial class EmojiPickerPage : GalleryPage
{
    public EmojiPickerPage() => InitializeComponent();

    public IReadOnlyList<CfEmojiGroup> Emoji { get; } = new CfEmojiGroup[]
    {
        new("people", "People", new CfEmoji[]
        {
            new("smile", "Smile", "🙂", "happy"),
            new("laugh", "Laugh", "😄", "happy joke"),
            new("thumbs-up", "Thumbs up", "👍", "yes ok"),
        }),
        new("nature", "Nature", new CfEmoji[]
        {
            new("tree", "Tree", "🌳", "forest"),
            new("sun", "Sun", "☀️", "weather"),
        }),
    };

    public IReadOnlyList<CfEmojiGroup> Stickers { get; } = new CfEmojiGroup[]
    {
        new(
            "hearts",
            "Hearts",
            new CfEmoji[] { new("heart", "Red heart", new BitmapImage(new Uri("ms-appx:///Assets/heart.png"))) },
            Detail: () => new HyperlinkButton { Content = "Source", NavigateUri = new Uri("https://example.com/") }),
    };

    void Choose(object? sender, CfEmoji emoji) => Chosen.Text = emoji.Label;
}
