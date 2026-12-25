use cofob_design_system::{
    AppShell, AppShellWidth, Container, Heading, LinkItem, Navbar, NavbarCollapse, Panel, Sidebar,
    SidebarGroup, Splitter, SplitterPane, StatusBar, Theme, color, length,
};
use gpui::{App, Div, IntoElement, ParentElement as _, Styled as _, Window, div};

use crate::example::{page, wide_example};

fn title(text: &'static str) -> Container {
    Container::new().child(Heading::new(text).level(1))
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let theme = Theme::current(window, cx);
    let border = color(theme.palette.border);
    let frame = |shell| {
        div()
            .w_full()
            .h(length(260.))
            .border_1()
            .border_color(border)
            .child(shell)
    };
    let bar = |text: &'static str| div().py_2().child(Container::new().child(text));

    page(window, cx)
        .child(wide_example(
            "Basic",
            frame(
                AppShell::new("basic")
                    .header(bar("Field notes"))
                    .footer(bar("Published under CC BY 4.0"))
                    .child(title("Latest entries")),
            ),
        ))
        .child(wide_example(
            "With navigation",
            frame(
                AppShell::new("navigation")
                    .header(
                        Navbar::new("navbar", "Field notes")
                            .menu_label("Primary")
                            .links([
                                LinkItem::new("Blog").current(true),
                                LinkItem::new("Projects"),
                            ]),
                    )
                    .footer(bar("© 2026 Field notes"))
                    .child(title("Latest entries")),
            ),
        ))
        .child(wide_example(
            "With a sidebar",
            frame(
                AppShell::new("sidebar")
                    .header(
                        Navbar::new("navbar", "Shop")
                            .menu_label("Primary")
                            .collapse_at(NavbarCollapse::Never),
                    )
                    .sidebar(Sidebar::new("sidebar").label("Admin").group(
                        SidebarGroup::new([
                            LinkItem::new("Orders").current(true),
                            LinkItem::new("Customers"),
                        ]),
                    ))
                    .footer(bar("© 2026 Shop"))
                    .child(title("Orders")),
            ),
        ))
        .child(wide_example(
            "Wide page",
            frame(
                AppShell::new("wide")
                    .width(AppShellWidth::Wide)
                    .header(Navbar::new("navbar", "Field notes").links([LinkItem::new("Entries")]))
                    .child(title("Latest entries")),
            ),
        ))
        .child(wide_example(
            "Application that fills the window",
            frame(
                AppShell::new("full-height")
                    .full_height(true)
                    .footer(StatusBar::new("status").item("1 file"))
                    .child(files()),
            ),
        ))
}

fn files() -> impl IntoElement {
    Splitter::new("files")
        .pane(
            SplitterPane::new(
                "files",
                Panel::new("files").title("Files").child("notes.md"),
            )
            .label("Files")
            .size(200.),
        )
        .pane(SplitterPane::new(
            "text",
            Panel::new("text")
                .title("notes.md")
                .child("Buy a new belt for the printer."),
        ))
}
