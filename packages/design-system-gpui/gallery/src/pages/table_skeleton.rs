use cofob_design_system::{
    Button, ButtonVariant, Gap, Size, Stack, Table, TableColumn, TableRow, TableSkeleton,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div, rems};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let loading = window.use_keyed_state("loading", cx, |_, _| true);
    let is_loading = *loading.read(cx);
    let invoices = Table::new("invoices", "Invoices")
        .min_width(rems(20.))
        .column(TableColumn::new("Invoice").row_header())
        .column(TableColumn::new("Total").numeric());
    let invoices = if is_loading {
        invoices.body(TableSkeleton::new().rows(2).label("Loading invoices"))
    } else {
        invoices.body([
            TableRow::new().cell("June").cell("€16"),
            TableRow::new().cell("July").cell("€18"),
        ])
    };

    page(window, cx)
        .child(wide_example(
            "Basic",
            Table::new("files", "Files")
                .min_width(rems(20.))
                .column(TableColumn::new("Name").row_header())
                .column(TableColumn::new("Size").numeric())
                .body(TableSkeleton::new()),
        ))
        .child(wide_example(
            "Loading and data",
            Stack::new().gap(Gap::Sm).child(invoices).child(
                div().flex().child(
                    Button::new(
                        "toggle",
                        if is_loading {
                            "Show data"
                        } else {
                            "Show loading"
                        },
                    )
                    .size(Size::Sm)
                    .variant(ButtonVariant::Secondary)
                    .on_click(move |_, _, cx| loading.write(cx, !is_loading)),
                ),
            ),
        ))
}
