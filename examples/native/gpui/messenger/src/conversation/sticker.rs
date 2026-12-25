use cofob_design_system::{AnimatedSticker, AnimatedStickerModel, StickerPlayback};
use gpui::{
    AnyElement, App, InteractiveElement as _, IntoElement, ParentElement as _, Pixels, Role,
    StatefulInteractiveElement as _, Styled as _, StyledImage as _, div, img,
    prelude::FluentBuilder as _,
};

use crate::{
    data::stickers::{find_sticker, sticker_files},
    media::stickers::Stickers,
};

/// A sticker. While its file loads, and without a network, it is a large emoji.
pub fn sticker_picture(
    id: &str,
    size: Pixels,
    playback: StickerPlayback,
    cx: &mut App,
) -> AnyElement {
    let Some((pack, sticker)) = find_sticker(id) else {
        return div().size(size).into_any_element();
    };
    let (still, animation) = sticker_files(pack, sticker);
    let animation = animation.filter(|_| playback == StickerPlayback::Auto);
    let (still, animation) = Stickers::global(cx).update(cx, |stickers, cx| {
        let still = stickers.file(&still, cx);
        (still, animation.and_then(|url| stickers.file(&url, cx)))
    });
    let place = div()
        .id(format!("sticker {id}"))
        .size(size)
        .flex()
        .items_center()
        .justify_center();
    match (still, animation) {
        (Some(still), Some(animation)) => {
            let model = AnimatedStickerModel::new(animation).first_frame(still);
            place
                .child(AnimatedSticker::new(model, sticker.label).id("animated"))
                .into_any_element()
        }
        (Some(still), None) => place
            .role(Role::Image)
            .aria_label(sticker.label)
            .child(img(still).size_full().object_fit(gpui::ObjectFit::Contain))
            .into_any_element(),
        (None, _) => place
            .role(Role::Image)
            .aria_label(sticker.label)
            .text_size(size * 0.6)
            .line_height(size)
            .map(|this| this.child(sticker.emoji))
            .into_any_element(),
    }
}
