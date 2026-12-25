use cofob_design_system::{Align, DropdownMenu, Gap, MenuBar, MenuItem, Size, Stack, Text};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, rems};

use crate::example::{example, page};

/// A menu with one item.
fn menu(id: &'static str, label: &'static str, item: &'static str) -> MenuItem {
    MenuItem::new(id, label).submenu([MenuItem::new(item, item)])
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let features = drawing(window, cx);
    if cfg!(target_os = "macos") {
        // The system has one menu bar for the window.
        return page(window, cx)
            .child(example(
                "Shortcuts, states, and submenus",
                Text::new("The menus are in the menu bar of the system."),
            ))
            .child(features);
    }
    let application = || {
        [
            menu("file", "File", "New"),
            menu("edit", "Edit", "Undo"),
            menu("view", "View", "Zoom in"),
            menu("window", "Window", "Minimize"),
            menu("help", "Help", "About"),
        ]
    };

    page(window, cx)
        .child(example(
            "Basic",
            MenuBar::new("editor", "Editor")
                .item(MenuItem::new("file", "File").submenu([
                    MenuItem::new("new", "New"),
                    MenuItem::new("open", "Open"),
                ]))
                .item(MenuItem::new("edit", "Edit").submenu([
                    MenuItem::new("undo", "Undo"),
                    MenuItem::new("redo", "Redo"),
                ])),
        ))
        .child(example("Shortcuts, states, and submenus", features))
        .child(example(
            "Sizes",
            Stack::new().gap(Gap::Sm).align(Align::Start).children(
                [
                    ("Small", Size::Sm),
                    ("Medium", Size::Md),
                    ("Large", Size::Lg),
                ]
                .map(|(label, size)| {
                    MenuBar::new(label, label)
                        .size(size)
                        .item(menu("file", "File", "New"))
                        .item(menu("edit", "Edit", "Undo"))
                }),
            ),
        ))
        .child(example(
            "In a narrow container",
            Stack::new()
                .align(Align::Start)
                .w(rems(12.))
                .child(MenuBar::new("application", "Application").items(application()))
                .child(DropdownMenu::new("menu", "Menu").items(application())),
        ))
}

fn drawing(window: &mut Window, cx: &mut App) -> MenuBar {
    let grid = window.use_keyed_state("grid", cx, |_, _| true);
    MenuBar::new("drawing", "Drawing")
        .item(MenuItem::new("file", "File").submenu([
            MenuItem::new("save", "Save").shortcut("mod+s"),
            MenuItem::new("export", "Export").submenu([
                MenuItem::new("png", "PNG"),
                MenuItem::new("svg", "SVG"),
            ]),
        ]))
        .item(
            MenuItem::new("view", "View")
                .submenu([MenuItem::new("grid", "Grid").checkbox(*grid.read(cx))]),
        )
        .item(MenuItem::new("help", "Help").href("https://design.cofob.dev"))
        .on_select(move |id, _, cx| {
            if id == "grid" {
                let value = *grid.read(cx);
                grid.write(cx, !value);
            }
        })
}
