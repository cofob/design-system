use cofob_design_system::{
    Badge, Card, DescriptionItem, DescriptionList, DescriptionListLayout, Link, Tone,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = DescriptionList::new("basic")
        .item(DescriptionItem::new("Status", "Deployed"))
        .item(DescriptionItem::new("Branch", "main"));
    let side_by_side = DescriptionList::new("side-by-side")
        .layout(DescriptionListLayout::SideBySide)
        .term_width(128.)
        .item(DescriptionItem::new("Upload size", "5 MB"))
        .item(DescriptionItem::new("Formats", "PNG, JPEG, WebP"));
    let numbers = DescriptionList::new("numbers")
        .layout(DescriptionListLayout::SideBySide)
        .align_end(true)
        .item(DescriptionItem::new("Photos", "1,284"))
        .item(DescriptionItem::new("Videos", "96"))
        .item(DescriptionItem::new("Free space", "12.4 GB"));
    let columns = DescriptionList::new("columns")
        .min_column_width(128.)
        .item(DescriptionItem::new("Status", "Deployed"))
        .item(DescriptionItem::new("Branch", "main"))
        .item(DescriptionItem::new("Region", "Frankfurt"))
        .item(DescriptionItem::new("Duration", "42 s"));
    let divided = DescriptionList::new("divided")
        .divided(true)
        .item(DescriptionItem::new("Started", "19 July, 09:00"))
        .item(DescriptionItem::new("Duration", "42 seconds"));
    let total = DescriptionList::new("total")
        .layout(DescriptionListLayout::SideBySide)
        .divided(true)
        .item(DescriptionItem::new("Keyboard", "€189.00").detail("Aluminum"))
        .item(DescriptionItem::new("Keycaps", "€95.00").detail("Walnut"))
        .item(DescriptionItem::new("Shipping", "€14.00").detail("Express"))
        .item(DescriptionItem::new("Total", "€298.00").total(true));
    let content = DescriptionList::new("content")
        .item(DescriptionItem::new("Maintainers", "Alex").value("Sam"))
        .item(DescriptionItem::new(
            "Repository",
            Link::new("repository", "cofob/design-system")
                .href("https://github.com/cofob/design-system"),
        ));
    let plan = DescriptionList::new("plan")
        .layout(DescriptionListLayout::SideBySide)
        .divided(true)
        .item(DescriptionItem::new(
            "Plan",
            Badge::new("Pro").tone(Tone::Accent),
        ))
        .item(DescriptionItem::new("Renews", "1 August"))
        .item(DescriptionItem::new("Price", "€12 per month"));

    page(window, cx)
        .child(example("Basic", column(0.).child(basic)))
        .child(example("Side by side", column(0.).child(side_by_side)))
        .child(example("Numbers", column(0.).child(numbers)))
        .child(wide_example("Columns", columns))
        .child(example("Divided", column(0.).child(divided)))
        .child(wide_example("Details and total", total))
        .child(example("Custom content", column(0.).child(content)))
        .child(wide_example("In a card", Card::new().child(plan)))
}
