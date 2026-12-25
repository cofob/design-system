use std::time::Duration;

use cofob_design_system::{
    Badge, ButtonGroup, ButtonVariant, Gap, Icon, IconButton, IconButtonSize, Inline, Side, Tone,
};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, Window,
};

use crate::{
    example::{example, page},
    icons,
};

struct IconButtonPage {
    loading: bool,
    pinned: bool,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| IconButtonPage {
        loading: false,
        pinned: false,
    })
    .into()
}

impl IconButtonPage {
    fn refresh(&mut self, cx: &mut Context<Self>) {
        self.loading = true;
        cx.notify();
        cx.spawn(async move |page, cx| {
            cx.background_executor().timer(Duration::from_secs(2)).await;
            page.update(cx, |page, cx| {
                page.loading = false;
                cx.notify();
            })
        })
        .detach();
    }
}

impl Render for IconButtonPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let button = |id: &'static str, label: &'static str, icon| {
            IconButton::new(id, label).icon(Icon::new(icon))
        };
        let variants = Inline::new()
            .gap(Gap::Sm)
            .child(button("add", "Add", icons::PLUS).variant(ButtonVariant::Primary))
            .child(button("edit", "Edit", icons::PENCIL))
            .child(button("share", "Share", icons::SHARE_2).variant(ButtonVariant::Ghost))
            .child(button("delete", "Delete", icons::TRASH_2).variant(ButtonVariant::Danger));
        let tones = Inline::new()
            .gap(Gap::Sm)
            .child(button("approve", "Approve", icons::CHECK).tone(Tone::Success))
            .child(button("reject", "Reject", icons::X).tone(Tone::Danger));
        let sizes = Inline::new()
            .gap(Gap::Sm)
            .child(button("xs", "Extra small", icons::PLUS).size(IconButtonSize::Xs))
            .child(button("sm", "Small", icons::PLUS).size(IconButtonSize::Sm))
            .child(button("md", "Medium", icons::PLUS).size(IconButtonSize::Md))
            .child(button("lg", "Large", icons::PLUS).size(IconButtonSize::Lg));
        let tooltip = ButtonGroup::new("selected", "Selected objects")
            .child(button("duplicate", "Duplicate", icons::COPY).shortcut("mod+d"))
            .child(
                button("remove", "Delete", icons::TRASH_2)
                    .tooltip(Side::Bottom)
                    .shortcut("Delete"),
            );
        let text = IconButton::new("bold", "Bold").content("B");
        let link = button("settings", "Settings", icons::SETTINGS).href("https://cofob.dev");
        let loading = button("refresh", "Refresh", icons::REFRESH_CW)
            .loading(self.loading)
            .on_click(cx.listener(|page, _, _, cx| page.refresh(cx)));
        let toggle = button("pin", "Pin note", icons::PIN)
            .variant(if self.pinned {
                ButtonVariant::Primary
            } else {
                ButtonVariant::Secondary
            })
            .pressed(self.pinned)
            .on_click(cx.listener(|page, _, _, cx| {
                page.pinned = !page.pinned;
                cx.notify();
            }));
        let badges = Inline::new()
            .child(button("notifications", "Notifications", icons::BELL).badge(Badge::Count(3)))
            .child(
                button("inbox", "Inbox", icons::INBOX)
                    .badge(Badge::Count(120))
                    .badge_label("120 unread"),
            )
            .child(button("messages", "Messages", icons::MESSAGE_SQUARE).badge(Badge::Dot));

        page(window, cx)
            .child(example("Basic", button("basic", "Add item", icons::PLUS)))
            .child(example("Variants", variants))
            .child(example("Tones", tones))
            .child(example("Sizes", sizes))
            .child(example("Tooltip and shortcut", tooltip))
            .child(example("Text content", text))
            .child(example("Link", link))
            .child(example("Loading", loading))
            .child(example("Toggle", toggle))
            .child(example("Count and dot", badges))
    }
}
