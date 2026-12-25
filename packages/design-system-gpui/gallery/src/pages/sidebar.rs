use cofob_design_system::{Link, LinkItem, Sidebar, SidebarGroup};
use gpui::{App, Div, FontWeight, ParentElement as _, Styled as _, Window, div};

use crate::{
    example::{page, wide_example},
    icons::{HOUSE, INBOX, USERS},
};

fn current(label: &'static str) -> LinkItem {
    LinkItem::new(label).current(true)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example(
            "Basic",
            Sidebar::new("site").group(SidebarGroup::new([
                current("Components"),
                LinkItem::new("Foundations"),
                LinkItem::new("Installation"),
            ])),
        ))
        .child(wide_example(
            "Icons and badges",
            Sidebar::new("team").label("Team").group(SidebarGroup::new([
                current("Overview").icon(HOUSE),
                LinkItem::new("Inbox").icon(INBOX).badge("12"),
                LinkItem::new("Members").icon(USERS),
            ])),
        ))
        .child(wide_example(
            "Collapsible groups",
            Sidebar::new("documentation")
                .label("Documentation")
                .group(SidebarGroup::new([LinkItem::new("Setup")]).label("Start"))
                .group(
                    SidebarGroup::new([current("Themes"), LinkItem::new("Forms")])
                        .label("Guides")
                        .collapsible(true),
                )
                .group(
                    SidebarGroup::new([LinkItem::new("Tokens"), LinkItem::new("Types")])
                        .label("Reference")
                        .collapsible(true)
                        .default_open(false),
                ),
        ))
        .child(wide_example(
            "Header and footer",
            Sidebar::new("admin")
                    .label("Admin")
                    .header(div().font_weight(FontWeight::BOLD).child("Field notes"))
                    .footer(Link::new("log-out", "Log out"))
                    .group(SidebarGroup::new([
                        current("Posts"),
                        LinkItem::new("Comments"),
                    ])),
        ))
        .child(wide_example(
            "Labels",
            Sidebar::new("settings")
                .label("Settings")
                .trigger_label("Settings")
                .close_label("Close settings")
                .group(SidebarGroup::new([
                    current("Profile"),
                    LinkItem::new("Billing"),
                ])),
        ))
}
