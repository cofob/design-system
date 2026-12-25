using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.Messenger.UI;

/// <summary>The emoji and the stickers over the composer.</summary>
static class EmojiFlyout
{
    public static IReadOnlyList<CfEmojiGroup> Emoji { get; } =
        EmojiList.Groups.Select(group => new CfEmojiGroup(group.Label, group.Label, group.Items.Select(emoji => new CfEmoji(emoji.Id, emoji.Label, emoji.Id, emoji.Keywords)).ToArray())).ToArray();

    static readonly CfEmojiGroup[] stickers =
    [
        .. Stickers.Packs.Select(pack => new CfEmojiGroup(pack.Id, pack.Label, pack.Stickers.Select(sticker =>
            new CfEmoji(sticker.Id, sticker.Label, (Func<UIElement>)(() => MessageView.StickerPicture(sticker.Id, 64, true)), sticker.Emoji)).ToArray())),
    ];

    /// <summary>An emoji keeps the flyout open, and a sticker closes it.</summary>
    public static Flyout Create(Action<string> insertEmoji, Action<string> sendSticker)
    {
        var flyout = new Flyout { Placement = FlyoutPlacementMode.TopEdgeAlignedRight };
        var emoji = new CfEmojiPicker { Groups = Emoji, SearchLabel = "Search emoji" };
        emoji.ItemClick += (_, item) => insertEmoji(item.Id);
        var pictures = new CfEmojiPicker { Groups = stickers, SearchLabel = "Search stickers", Size = CfSize.Lg };
        pictures.ItemClick += (_, item) =>
        {
            flyout.Hide();
            sendSticker(item.Id);
        };
        var tabs = new CfTabs
        {
            Width = 344,
            Height = 400,
            IsScrollable = false,
            Items = { new CfTab { Header = "Emoji", Content = emoji }, new CfTab { Header = "Stickers", Content = pictures } },
        };
        AutomationProperties.SetName(tabs, "Emoji and stickers");
        flyout.Content = tabs;
        return flyout;
    }
}
