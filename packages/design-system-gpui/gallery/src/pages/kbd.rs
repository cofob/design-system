use cofob_design_system::{
    DescriptionItem, DescriptionList, DescriptionListLayout, Gap, Inline, Kbd, Text,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let labels = Inline::new()
        .gap(Gap::Sm)
        .child(Kbd::new("⇪").label("Caps Lock"))
        .child(Kbd::keys(["⌘", "."]).label("Command and period"));
    let list = DescriptionList::new("shortcuts")
        .layout(DescriptionListLayout::SideBySide)
        .term_width(128.)
        .item(DescriptionItem::new("Search", Kbd::keys(["Ctrl", "K"])))
        .item(DescriptionItem::new("Save", Kbd::keys(["Ctrl", "S"])));

    page(window, cx)
        .child(example(
            "Basic",
            Text::new("Press ")
                .child(Kbd::new("Esc"))
                .child(" to close."),
        ))
        .child(example(
            "Key combination",
            Kbd::keys(["Ctrl", "Shift", "P"]),
        ))
        .child(example(
            "Keys of the platform",
            Kbd::shortcut("mod+shift+p"),
        ))
        .child(example(
            "Key sequence",
            Kbd::keys(["G", "N"]).separator("then"),
        ))
        .child(example("Spoken label", labels))
        .child(example("Shortcut list", column(0.).child(list)))
}
