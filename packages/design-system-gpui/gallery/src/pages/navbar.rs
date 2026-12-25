use cofob_design_system::{
    BlueLine, Card, Gap, LinkItem, Navbar, NavbarCollapse, NavbarMenu, NavbarSurface, ScrollArea,
    Stack, Text, ThemeToggle,
};
use gpui::{App, Div, IntoElement as _, ParentElement as _, Styled as _, Window, div, rems};

use crate::example::{page, wide_example};

const MESSAGES: [&str; 6] = [
    "Your order left the warehouse.",
    "The meeting moved to Thursday.",
    "The invoice for July is ready.",
    "Two new comments on your photo.",
    "The backup finished at 03:12.",
    "Your library books are due on Friday.",
];

fn links<const N: usize>(labels: [&'static str; N]) -> [LinkItem; N] {
    labels.map(LinkItem::new)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let is_open = *open.read(cx);

    page(window, cx)
        .child(wide_example(
            "Basic",
            Navbar::new("site", "Field notes").links([
                LinkItem::new("Blog").current(true),
                LinkItem::new("Projects"),
                LinkItem::new("About"),
            ]),
        ))
        .child(wide_example(
            "Brand and actions",
            Navbar::new("docs", BlueLine::new("Docs"))
                .on_home("Docs home", |_, _, _| {})
                .menu_label("Documentation")
                .links(links(["Install", "API"]))
                .actions(ThemeToggle::new("theme")),
        ))
        .child(wide_example(
            "Collapse width",
            Stack::new()
                .gap(Gap::None)
                .child(
                    Navbar::new("tablet", "Tablet")
                        .menu_label("Tablet")
                        .menu_toggle_label("Shop menu")
                        .collapse_at(NavbarCollapse::Tablet)
                        .links(links(["Shop", "Cart"])),
                )
                .child(
                    Navbar::new("never", "Never")
                        .menu_label("Never")
                        .collapse_at(NavbarCollapse::Never)
                        .links(links(["Shop", "Cart"])),
                ),
        ))
        .child(wide_example(
            "Menu and surface",
            Navbar::new("gallery", "Gallery")
                .menu_label("Gallery")
                .menu_variant(NavbarMenu::Flush)
                .surface(NavbarSurface::Translucent)
                .links(links(["Photos", "Albums"])),
        ))
        .child(wide_example(
            "Sticky",
            div()
                .flex()
                .flex_col()
                .h(rems(16.))
                .child(
                    Navbar::new("messages", "Messages")
                        .menu_label("Messages")
                        .sticky(true)
                        .links(links(["News", "Archive"])),
                )
                .child(
                    div().flex_1().min_h_0().child(
                        ScrollArea::new("list").child(
                            Stack::new().children(
                                MESSAGES.map(|message| Card::new().child(message).into_any_element()),
                            ),
                        ),
                    ),
                ),
        ))
        .child(wide_example(
            "Controlled",
            Stack::new()
                .gap(Gap::None)
                .child(
                    Navbar::new("mail", "Mail")
                        .menu_label("Mail")
                        .open(is_open)
                        .on_open_change(move |value, _, cx| open.write(cx, value))
                        .links(links(["Inbox", "Sent"])),
                )
                .child(Text::new(if is_open {
                    "Small screen menu: open"
                } else {
                    "Small screen menu: closed"
                })),
        ))
}
