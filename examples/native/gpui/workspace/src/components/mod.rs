mod attachment;
mod details;
mod page;
mod rich_text;

use cofob_design_system::{
    Avatar, Badge, Gap, Icon, Inline, Link, LinkItem, Size, StatusIndicator, Tone,
};
use gpui::{ElementId, ParentElement as _, SharedString, Window};

pub use self::{
    attachment::Attachment,
    details::{MasterDetail, SidePanel},
    page::Page,
    rich_text::rich_text,
};
use crate::{
    format::{self, Format},
    icons,
    router::{self, Route},
    store::Workspace,
    types::{FileKind, Id, Presence, Status, Task},
};

/// The width of the window in pixels at a zoom of 1.
fn width(window: &Window) -> f32 {
    window.viewport_size().width / window.rem_size() * 16.
}

/// One pane at a time. The sidebar is a drawer from the same width.
pub fn is_phone(window: &Window) -> bool {
    width(window) < 768.
}

/// Space for the details of a task, a file, or a note.
pub fn is_wide(window: &Window) -> bool {
    width(window) >= 1600.
}

/// A link to a page of the app.
pub fn link(
    id: impl Into<ElementId>,
    label: impl Into<SharedString>,
    route: impl Into<Route>,
) -> Link {
    let route = route.into();
    Link::new(id, label).on_click(move |_, _, cx| router::open(route.clone(), cx))
}

/// A link to a page of the app in a navigation.
pub fn link_item(label: impl Into<SharedString>, route: impl Into<Route>) -> LinkItem {
    let route = route.into();
    LinkItem::new(label).on_click(move |_, _, cx| router::open(route.clone(), cx))
}

pub fn due_date(task: &Task, format: &Format) -> Option<Badge> {
    if task.due.is_empty() {
        return None;
    }
    let today = format.date_in(0);
    let late = task.due < today && task.status != Status::Done;
    let day = if task.due == today {
        "Today".into()
    } else {
        format::day(&task.due)
    };
    let badge = if late {
        Badge::new(format!("Late: {day}")).tone(Tone::Danger)
    } else {
        Badge::new(day)
    };
    Some(badge.size(Size::Sm))
}

pub fn people(ids: &[Id], workspace: &Workspace) -> Inline {
    let avatars = ids.iter().map(|id| {
        let name = workspace.person(id).name.clone();
        Avatar::new(name.clone())
            .id(id.clone())
            .alt(name)
            .size(Size::Sm)
    });
    Inline::new().gap(Gap::Xs).children(avatars)
}

pub fn presence(presence: Presence) -> StatusIndicator {
    StatusIndicator::new(presence.label()).tone(match presence {
        Presence::Online => Tone::Success,
        Presence::Away => Tone::Warning,
        Presence::Offline => Tone::Neutral,
    })
}

pub fn file_icon(kind: FileKind) -> Icon {
    Icon::new(match kind {
        FileKind::Image => icons::IMAGE,
        FileKind::Video => icons::FILM,
        FileKind::Audio => icons::AUDIO_LINES,
        FileKind::Recording => icons::SQUARE_TERMINAL,
        FileKind::Text => icons::FILE_TEXT,
    })
}
