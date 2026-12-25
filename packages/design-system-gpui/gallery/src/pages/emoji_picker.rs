use cofob_design_system::{
    EmojiPicker, EmojiPickerGroup, EmojiPickerItem, EmojiPickerSize, Gap, Link, Stack, Text,
};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, SharedString,
    Styled as _, StyledImage as _, Window, img, prelude::FluentBuilder as _,
};

use crate::{
    drawings::heart,
    example::{page, wide_example},
};

struct EmojiPickerPage {
    chosen: SharedString,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| EmojiPickerPage {
        chosen: SharedString::default(),
    })
    .into()
}

impl Render for EmojiPickerPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let groups = [
            EmojiPickerGroup::new(
                "People",
                [
                    EmojiPickerItem::new("smile", "Smile", "🙂").keywords("happy"),
                    EmojiPickerItem::new("laugh", "Laugh", "😄").keywords("happy joke"),
                    EmojiPickerItem::new("thumbs-up", "Thumbs up", "👍").keywords("yes ok"),
                ],
            ),
            EmojiPickerGroup::new(
                "Nature",
                [
                    EmojiPickerItem::new("tree", "Tree", "🌳").keywords("forest"),
                    EmojiPickerItem::new("sun", "Sun", "☀️").keywords("weather"),
                ],
            ),
        ];
        let picture = img(heart())
            .size_full()
            .object_fit(gpui::ObjectFit::Contain);
        let stickers = EmojiPickerGroup::new(
            "Hearts",
            [EmojiPickerItem::new("heart", "Red heart", picture)],
        )
        .detail(Link::new("source", "Source"));
        page(window, cx)
            .child(wide_example(
                "Basic",
                Stack::new()
                    .gap(Gap::Sm)
                    .child(EmojiPicker::new("basic", groups).on_select(cx.listener(
                        |page, id: &SharedString, _, cx| {
                            page.chosen = id.clone();
                            cx.notify();
                        },
                    )))
                    .when(!self.chosen.is_empty(), |this| {
 this.child(Text::new(self.chosen.clone()))
 }),
            ))
            .child(wide_example(
                "Stickers",
                EmojiPicker::new("stickers", [stickers])
                    .size(EmojiPickerSize::Lg)
                    .search_label("Search stickers")
                    .empty_label("No stickers found"),
            ))
    }
}
