use cofob_design_system::{
    Button, ButtonVariant, EmptyState, Icon, Kbd, Size, Stack, Text, TextField,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    example::{page, text, wide_example},
    icons,
};

const NOTES: [&str; 3] = ["Reading list", "Release plan", "Travel"];

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let query = text("query", "Invoice", window, cx);
    let value = query.read(cx).value(cx);
    let results: Vec<&str> = NOTES
        .into_iter()
        .filter(|note| note.to_lowercase().contains(&value.to_lowercase()))
        .collect();
    let empty = results.is_empty().then(|| {
        let query = query.clone();
        EmptyState::new("No results")
            .description(format!("No note contains “{value}”."))
            .action(
                Button::new("clear", "Clear search")
                    .size(Size::Sm)
                    .variant(ButtonVariant::Secondary)
                    .on_click(move |_, window, cx| {
                        query.update(cx, |query, cx| query.set_value("", window, cx))
                    }),
            )
    });
    let search = Stack::new()
        .child(TextField::new(&query).label("Search notes"))
        .children(results.into_iter().map(|note| Text::new(note).id(note)))
        .children(empty);

    page(window, cx)
        .child(wide_example(
            "Basic",
            EmptyState::new("No comments").description("Comments on your notes appear here."),
        ))
        .child(wide_example(
            "Icon and action",
            EmptyState::new("No posts")
                .icon(Icon::new(icons::FILE_TEXT))
                .description("Posts are private until you publish them.")
                .action(Button::new("create", "Create a post").size(Size::Sm)),
        ))
        .child(wide_example(
            "Additional content",
            EmptyState::new("No notes").child(
                Text::new("Press ")
                    .child(Kbd::new("N"))
                    .child(" to create a note."),
            ),
        ))
        .child(wide_example("No search results", search))
}
