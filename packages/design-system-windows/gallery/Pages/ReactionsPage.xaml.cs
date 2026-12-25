using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Media.Imaging;

namespace Cofob.Gallery.Pages;

public sealed partial class ReactionsPage : GalleryPage
{
    public ReactionsPage() => InitializeComponent();

    public IReadOnlyList<CfReaction> Chosen { get; } = new CfReaction[]
    {
        new("thumbs-up", "Thumbs up", "👍", 3, IsSelected: true, Title: "Ada, Noor, and you"),
        new("party", "Party", "🎉", 1, Title: "Ada"),
    };

    public IReadOnlyList<CfReaction> Hearts { get; } = new CfReaction[]
    {
        new("heart", "Heart", new BitmapImage(new Uri("ms-appx:///Assets/heart.png")), 12),
    };

    public IReadOnlyList<CfEmojiGroup> Emoji { get; } = new CfEmojiGroup[]
    {
        new("emoji", "Emoji", new CfEmoji[] { new("thumbs-up", "Thumbs up", "👍"), new("eyes", "Eyes", "👀"), new("party", "Party", "🎉") }),
    };

    void Toggle(object? sender, CfReaction reaction) => Message.Items = Message.Items!.Select(item => item != reaction ? item
        : item with { IsSelected = !item.IsSelected, Count = item.Count + (item.IsSelected ? -1 : 1) }).ToArray();

    void Add(object? sender, CfEmoji emoji)
    {
        Picker.Hide();
        var items = Plan.Items ?? Array.Empty<CfReaction>();
        if (items.All(item => item.Id != emoji.Id)) Plan.Items = items.Append(new(emoji.Id, emoji.Label, emoji.Icon, 1, IsSelected: true)).ToArray();
    }

    void Remove(object? sender, CfReaction reaction) => Plan.Items = Plan.Items!.Where(item => item != reaction).ToArray();
}
