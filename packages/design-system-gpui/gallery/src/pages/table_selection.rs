use cofob_design_system::{
    Button, ButtonVariant, Gap, Inline, Size, Table, TableCheckbox, TableColumn, TableRow,
    TableSelection, Text,
};
use gpui::{App, Div, ParentElement as _, SharedString, Window, rems};

use crate::example::{page, wide_example};

fn table(id: &'static str, label: &'static str, all: &'static str, rows: &[SharedString]) -> Table {
    Table::new(id, label)
        .min_width(rems(20.))
        .column(TableCheckbox::all(all))
        .column(TableColumn::new("Name").row_header())
        .body(rows.iter().map(|row| {
            TableRow::new()
                .cell(TableCheckbox::new(row.clone(), format!("Select {row}")))
                .cell(row.clone())
        }))
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let files = ["notes.md", "photo.jpg", "report.pdf"].map(SharedString::from);
    let branches = window.use_keyed_state("branches", cx, |_, _| {
        ["search", "table", "upload"]
            .map(SharedString::from)
            .to_vec()
    });
    let selected = window.use_keyed_state("selected", cx, |_, _| Vec::<SharedString>::new());
    let rows = branches.read(cx).clone();
    let value = selected.read(cx).clone();
    let count = value.len();
    let remove = {
        let selected = selected.clone();
        move |cx: &mut App| {
            let removed = std::mem::take(&mut *selected.as_mut(cx));
            branches.update(cx, |branches, _| {
                branches.retain(|branch| !removed.contains(branch));
            });
        }
    };

    page(window, cx)
        .child(wide_example(
            "Basic",
            TableSelection::new("file-selection", files.clone())
                .default_value(["photo.jpg"])
                .child(table("files", "Files", "Select all files", &files)),
        ))
        .child(wide_example(
            "Actions for selected rows",
            TableSelection::new("branch-selection", rows.clone())
                .value(value)
                .on_value_change(move |value, _, cx| selected.write(cx, value.to_vec()))
                .selected_label("Branches selected")
                .child(
                    Inline::new()
                        .gap(Gap::Sm)
                        .child(
                            Button::new("delete", "Delete")
                                .size(Size::Sm)
                                .variant(ButtonVariant::Danger)
                                .disabled(count == 0)
                                .on_click(move |_, _, cx| remove(cx)),
                        )
                        .child(Text::new(format!("{count} selected"))),
                )
                .child(table("branches", "Branches", "Select all branches", &rows)),
        ))
}
