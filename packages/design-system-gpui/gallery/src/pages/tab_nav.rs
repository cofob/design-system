use cofob_design_system::{LinkItem, TabNav};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page, wide_example};

const PROJECT: [&str; 3] = ["Overview", "Issues", "Settings"];
const ACCOUNT: [&str; 12] = [
    "Profile",
    "Security",
    "Notifications",
    "Appearance",
    "Languages",
    "Connections",
    "Developers",
    "Billing",
    "Invoices",
    "Members",
    "Exports",
    "Audit log",
];

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let project = nav("project", "Project", &PROJECT, "Overview", window, cx);
    let account = nav("account", "Account", &ACCOUNT, "Exports", window, cx);
    page(window, cx)
        .child(example("Basic", project))
        .child(wide_example("Many links", account))
}

/// Links that change the current page.
fn nav(
    id: &'static str,
    label: &'static str,
    pages: &'static [&'static str],
    first: &'static str,
    window: &mut Window,
    cx: &mut App,
) -> TabNav {
    let current = window.use_keyed_state(id, cx, |_, _| first);
    let shown = *current.read(cx);
    TabNav::new(
        id,
        label,
        pages.iter().map(|page| {
            let current = current.clone();
            LinkItem::new(*page)
                .current(*page == shown)
                .on_click(move |_, _, cx| current.write(cx, page))
        }),
    )
}
