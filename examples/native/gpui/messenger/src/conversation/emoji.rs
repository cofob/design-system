use cofob_design_system::{
    ButtonVariant, EmojiPicker, EmojiPickerGroup, EmojiPickerItem, EmojiPickerSize, Icon,
    IconButton, IconButtonSize, Popover, Side, StickerPlayback, TabItem, Tabs,
};
use gpui::{App, Context, ParentElement as _, SharedString, Styled as _, Window, div, px, rems};

use super::{composer::Composer, sticker::sticker_picture};
use crate::{
    data::{emoji::EMOJI, stickers::PACKS},
    icons,
    media::stickers::Stickers,
    store::Messenger,
    types::Content,
};

pub fn emoji_picker(
    on_select: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
) -> EmojiPicker {
    let groups = EMOJI.iter().map(|group| {
        let items = group.items.iter().map(|emoji| {
            EmojiPickerItem::new(emoji.id, emoji.label.clone(), emoji.id).keywords(emoji.keywords)
        });
        EmojiPickerGroup::new(group.label, items)
    });
    EmojiPicker::new("emoji-picker", groups).on_select(on_select)
}

fn sticker_picker(cx: &mut App) -> EmojiPicker {
    let mut groups = Vec::new();
    for pack in PACKS {
        let items: Vec<_> = pack
            .stickers
            .iter()
            .map(|sticker| {
                let id = pack.sticker_id(sticker);
                let picture = sticker_picture(&id, px(56.), StickerPlayback::Static, cx);
                EmojiPickerItem::new(id, sticker.label, picture)
            })
            .collect();
        groups.push(EmojiPickerGroup::new(pack.label, items));
    }
    EmojiPicker::new("sticker-picker", groups)
        .size(EmojiPickerSize::Lg)
        .search_label("Search stickers")
}

impl Composer {
    /// The button with the emoji and the stickers.
    pub(super) fn emoji_popover(&self, cx: &mut Context<Self>) -> Popover {
        let button = IconButton::new("emoji", "Emoji and stickers")
            .icon(Icon::new(icons::SMILE))
            .variant(ButtonVariant::Ghost)
            .size(IconButtonSize::Md);
        let popover = Popover::new("emoji-popover", button)
            .placement(Side::Top)
            .open(self.emoji_open)
            .on_open_change({
                let this = cx.weak_entity();
                move |open, _, cx| {
                    if open {
                        // The network can be there again.
                        Stickers::global(cx).update(cx, |stickers, _| stickers.retry());
                    }
                    this.update(cx, |this, cx| this.set_emoji_open(open, cx))
                        .ok();
                }
            });
        if !self.emoji_open {
            return popover;
        }
        let input = self.input.clone();
        let emoji = emoji_picker(move |id, window, cx| {
            input.update(cx, |input, cx| input.insert(id.clone(), window, cx));
        });
        let this = cx.weak_entity();
        let chat = self.chat.clone();
        let stickers = sticker_picker(cx).on_select(move |id, _, cx| {
            this.update(cx, |this, cx| this.set_emoji_open(false, cx))
                .ok();
            let content = Content {
                sticker: Some(id.clone()),
                ..Content::default()
            };
            Messenger::change(cx, |messenger, cx| messenger.send(&chat, content, cx));
        });
        let tabs = Tabs::new(
            "emoji-tabs",
            "Emoji and stickers",
            [
                TabItem::new("emoji", "Emoji").child(emoji),
                TabItem::new("stickers", "Stickers").child(stickers),
            ],
        );
        popover.child(div().w(rems(20.)).child(tabs))
    }
}
