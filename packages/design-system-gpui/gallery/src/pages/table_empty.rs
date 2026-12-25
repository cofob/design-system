use cofob_design_system::{Button, EmptyState, Table, TableColumn, TableEmpty, TextPart};
use gpui::{App, Div, ParentElement as _, Window, rems};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example(
            "Basic",
            Table::new("files", "Files")
                .min_width(rems(20.))
                .column("Name")
                .column(TableColumn::new("Size").numeric())
                .body(TableEmpty::new("No files")),
        ))
        .child(wide_example(
            "With an action",
            Table::new("users", "Users")
                .min_width(rems(20.))
                .column("Name")
                .column("Role")
                .body(TableEmpty::new(TextPart::element(
                    "",
                    EmptyState::new("No users")
                        .description("Users that you invite appear here.")
                        .action(Button::new("invite", "Invite user")),
                ))),
        ))
}
