use cofob_design_system::{
    ButtonVariant, EmptyState, Icon, IconButton, List, ListItem, Popover, TextPart,
};
use gpui::{App, IntoElement, ParentElement as _, RenderOnce, Styled as _, Window, div, rems};

use crate::{icons, router, store::Workspace};

/// The button in the bar at the top, with the latest notifications.
#[derive(IntoElement)]
pub struct Notifications;

impl RenderOnce for Notifications {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let open = window.use_keyed_state("notifications-open", cx, |_, _| false);
        let workspace = Workspace::get(cx);
        let format = workspace.format();
        let unread = workspace.unread_notifications();
        let trigger = IconButton::new("trigger", "Notifications")
            .icon(Icon::new(icons::BELL))
            .variant(ButtonVariant::Ghost)
            .badge(unread as u32)
            .badge_label(format!("{unread} new"));
        let items = workspace.data.notifications.iter().take(8).map(|item| {
            let ago = format.ago(format!("ago {}", item.id), item.at);
            let (path, open) = (item.path.clone(), open.clone());
            ListItem::new(item.id.clone(), item.text.clone())
                .description(TextPart::from(ago))
                .on_click(move |_, _, cx| {
                    set_open(&open, false, cx);
                    router::open(path.as_ref(), cx);
                })
        });
        let items: Vec<ListItem> = items.collect();
        let list = if items.is_empty() {
            EmptyState::new("No notifications").into_any_element()
        } else {
            List::new("list")
                .label("Notifications")
                .items(items)
                .into_any_element()
        };
        let is_open = *open.read(cx);
        Popover::new("notifications", trigger)
            .open(is_open)
            .on_open_change(move |next, _, cx| set_open(&open, next, cx))
            .child(div().w(rems(22.)).child(list))
    }
}

/// The badge stays while the list is open.
fn set_open(open: &gpui::Entity<bool>, next: bool, cx: &mut App) {
    open.update(cx, |open, cx| {
        *open = next;
        cx.notify();
    });
    if !next {
        Workspace::change(cx, |workspace, _| workspace.mark_notifications_read());
    }
}
