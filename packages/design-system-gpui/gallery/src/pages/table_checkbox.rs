use cofob_design_system::{Table, TableCheckbox, TableColumn, TableRow, TableSelection};
use gpui::{App, Div, ParentElement as _, Window, rems};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx).child(wide_example(
        "Basic",
        TableSelection::new("selection", ["Ada", "Grace"]).child(
            Table::new("members", "Members")
                .min_width(rems(20.))
                .column(TableCheckbox::all("Select all members"))
                .column(TableColumn::new("Name").row_header())
                .body([
                    TableRow::new()
                        .cell(TableCheckbox::new("Ada", "Select Ada"))
                        .cell("Ada"),
                    TableRow::new()
                        .cell(TableCheckbox::new("Grace", "Select Grace"))
                        .cell("Grace"),
                    TableRow::new()
                        .cell(TableCheckbox::new("Linus", "Select Linus").disabled(true))
                        .cell("Linus"),
                ]),
        ),
    ))
}
