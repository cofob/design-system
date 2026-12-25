use cofob_design_system::{
    Avatar, ButtonVariant, Icon, IconButton, IconButtonSize, List, ListItem, ListVariant, Panel,
    PanelPadding, SearchField, Size, StatusBar, Table, TableRow, TextField,
};
use gpui::{App, Div, IntoElement, ParentElement as _, Styled as _, Window, div, relative, rems};

use crate::{
    example::{page, text, wide_example},
    icons::{PENCIL, TRASH_2},
};

const FILES: [&str; 8] = [
    "about.md",
    "blog.md",
    "contact.md",
    "index.md",
    "news.md",
    "photos.md",
    "projects.md",
    "uses.md",
];

fn area(height: f32, panel: impl IntoElement) -> Div {
    div().h(rems(height)).child(panel)
}

fn action(id: &'static str, label: &'static str, icon: &'static str) -> IconButton {
    IconButton::new(id, label)
        .icon(Icon::new(icon))
        .size(IconButtonSize::Sm)
        .variant(ButtonVariant::Ghost)
}

fn paragraphs<const N: usize>(texts: [&'static str; N]) -> Div {
    div().flex().flex_col().children(texts)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let query = text("query", "", window, cx);
    let command = text("command", "", window, cx);
    let searched = query.read(cx).value(cx).to_lowercase();
    let found: Vec<_> = FILES
        .iter()
        .filter(|file| file.contains(&searched))
        .collect();

    page(window, cx)
        .child(wide_example(
            "Basic",
            area(
                12.,
                Panel::new("release-notes")
                    .title("Release notes")
                    .action(action("edit", "Edit notes", PENCIL))
                    .action(action("delete", "Delete notes", TRASH_2))
                    .child(paragraphs([
                        "The search finds words with typing errors.",
                        "The export writes one file for each project.",
                        "The archive keeps deleted projects for 30 days.",
                        "The settings page loads two times faster.",
                    ])),
            ),
        ))
        .child(wide_example(
            "List with a search field",
            area(
                14.,
                Panel::new("pages")
                    .label("Pages")
                    .toolbar(
                        SearchField::new(&query)
                            .accessibility_label("Search pages")
                            .placeholder("Search pages")
                            .size(Size::Sm),
                    )
                    .footer(StatusBar::new("count").item(format!("{} pages", found.len())))
                    .child(
                        List::new("files")
                            .variant(ListVariant::Plain)
                            .items(found.into_iter().map(|file| ListItem::new(*file, *file))),
                    ),
            ),
        ))
        .child(wide_example(
            "Input at the bottom",
            area(
                12.,
                Panel::new("console")
                    .title("Console")
                    .heading_level(3)
                    .footer(
                        TextField::new(&command)
                            .accessibility_label("Command")
                            .placeholder("Command")
                            .size(Size::Sm),
                    )
                    .child(paragraphs([
                        "Server started on port 4321.",
                        "GET /index.html 200",
                        "GET /styles.css 200",
                        "GET /photo.webp 404",
                    ])),
            ),
        ))
        .child(wide_example(
            "Content that scrolls itself",
            area(
                14.,
                Panel::new("orders")
                    .title("Orders")
                    .padding(PanelPadding::None)
                    .scrollable(false)
                    .child(
                        Table::new("order-table", "Orders")
                            .max_height(relative(1.))
                            .column("Number")
                            .column("State")
                            .body((1041..=1048).map(|order| {
                                TableRow::new().cell(order.to_string()).cell("Paid")
                            })),
                    ),
            ),
        ))
        .child(wide_example(
            "Avatar and state",
            area(
                10.,
                Panel::new("person")
                    .title("Ada Reyes")
                    .description("Online")
                    .leading(Avatar::new("Ada Reyes").alt("").size(Size::Sm))
                    .child("The next meeting is on Monday."),
            ),
        ))
}
