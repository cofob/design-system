use cofob_design_system::{
    Button, ButtonVariant, EmptyState, Heading, HeadingSize, Icon, IconButton, Inline, Justify,
    List, ListItem, Popover, Size, Stack, TextPart,
};
use gpui::{App, IntoElement, ParentElement as _, RenderOnce, Styled as _, Window, div, rems};

use crate::{components::loaded, icons, router, store::Store};

/// The button in the bar at the top, with the latest notifications.
#[derive(IntoElement)]
pub struct Notifications;

impl RenderOnce for Notifications {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let open = window.use_keyed_state("notifications-open", cx, |_, _| false);
        let store = Store::get(cx);
        let format = store.format();
        let visible = store.visible_notifications();
        let unread = visible
            .iter()
            .filter(|notification| !notification.read)
            .count();
        let trigger = IconButton::new("trigger", "Notifications")
            .icon(Icon::new(icons::BELL))
            .variant(ButtonVariant::Ghost)
            .badge(unread as u32)
            .badge_label(format!("{unread} unread"));
        let header = Inline::new()
            .justify(Justify::Between)
            .child(Heading::new("Notifications").level(2).size(HeadingSize::Sm))
            .child(
                Button::new("read", "Mark all as read")
                    .variant(ButtonVariant::Ghost)
                    .size(Size::Sm)
                    .disabled(unread == 0)
                    .on_click(|_, _, cx| Store::mark_notifications_read(cx)),
            );
        let list = loaded("notifications", &store.notifications, |_| {
            if visible.is_empty() {
                return EmptyState::new("No notifications").into_any_element();
            }
            let items = visible.iter().take(6).map(|notification| {
                let id = &notification.id;
                let ago = format.ago(format!("ago {id}"), notification.created_at);
                let text = TextPart::from(ago);
                let (path, open) = (notification.path.clone(), open.clone());
                let item = ListItem::new(id.clone(), notification.title.clone())
                    .description(text)
                    .on_click(move |_, _, cx| {
                        open.update(cx, |open, _| *open = false);
                        router::open(path.as_ref(), cx);
                    });
                if notification.read {
                    item
                } else {
                    item.trailing("unread")
                }
            });
            List::new("list")
                .label("Notifications")
                .items(items)
                .into_any_element()
        });
        let is_open = *open.read(cx);
        Popover::new("notifications", trigger)
            .open(is_open)
            .on_open_change(move |next, _, cx| {
                open.update(cx, |open, cx| {
                    *open = next;
                    cx.notify();
                });
            })
            .child(
                div()
                    .w(rems(22.))
                    .child(Stack::new().child(header).child(list)),
            )
    }
}
