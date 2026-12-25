use cofob_design_system::{
    Code, DescriptionItem, DescriptionList, DescriptionListLayout, Kbd, Link, Prose, ProseItem,
    ProseList, ProseSize, ProseText, ResponsiveImage, Stack,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{drawing, page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = Prose::new("basic")
        .heading(2, "Write for the reader")
        .paragraph(
            ProseText::new("Put the result first. Link to the ")
                .child(Link::new("sources", "sources"))
                .child("."),
        );
    let elements = Prose::new("elements")
        .heading(3, "Style guide")
        .list(
            ProseList::bulleted()
                .item("Use short sentences.")
                .item(
                    ProseText::new("Mark commands as ")
                        .child(Code::new("code"))
                        .child("."),
                ),
        )
        .list(
            ProseList::numbered()
                .item("Write the draft.")
                .item("Check the links."),
        )
        .quote("Name the source of each quotation.")
        .code("npm run build");
    let lists = Prose::new("lists")
        .list(
            ProseList::numbered()
                .item(
                    ProseItem::new("Prepare the server.").list(
                        ProseList::bulleted()
                            .item("Install the updates.")
                            .item(
                                ProseText::new("Open port ")
                                    .child(Code::new("443"))
                                    .child("."),
                            ),
                    ),
                )
                .item("Start the service."),
        )
        .list(
            ProseList::bulleted()
                .item(ProseItem::new("Write the draft").task(true))
                .item(ProseItem::new("Check the links").task(false)),
        )
        .terms([
            ("Relay", "A server that forwards the traffic."),
            ("Client", "A program that connects to a relay."),
        ]);
    let row = |command: &'static str, key: &'static str, result: &'static str| -> Vec<ProseText> {
        vec![
            Code::new(command).into(),
            Kbd::new(key).into(),
            result.into(),
        ]
    };
    let table = Prose::new("table").table(
        "Commands",
        ["Command", "Key", "Result"],
        [
            row("save", "Ctrl+S", "Saves the file"),
            row("find", "Ctrl+F", "Opens the search"),
        ],
    );
    let mountains = drawing(
        r##"viewBox="0 0 640 240" width="640" height="240"><rect width="640" height="240" fill="#0369a1"/><path d="M0 240 220 80l130 110 90-60 200 110z" fill="#7dd3fc"/>"##,
    );
    let figure = Prose::new("figure")
        .paragraph("The path starts at the lake.")
        .child(
            ResponsiveImage::new(mountains, "Two mountains")
                .aspect_ratio(640. / 240.)
                .caption("The view from the north side."),
        )
        .rule()
        .paragraph("The second part is steep.");
    let components = Prose::new("components")
        .paragraph("The relay uses these settings.")
        .child(
            DescriptionList::new("settings")
                .layout(DescriptionListLayout::SideBySide)
                .divided(true)
                .item(DescriptionItem::new("Port", "8080"))
                .item(DescriptionItem::new("Protocol", "UDP")),
        )
        .paragraph("Restart it after a change.");
    let sizes = Stack::new()
        .child(Prose::new("narrow").paragraph(
            "Narrow: the default line length for articles. Long lines are difficult to read, so the text stops here.",
        ))
        .child(Prose::new("default").size(ProseSize::Default).paragraph(
            "Default: the width of the page content. Use it for articles that contain wide tables or code.",
        ))
        .child(Prose::new("full").size(ProseSize::Full).paragraph(
            "Full: the width of the parent element. Use it when another element limits the line length.",
        ));
    let readable = Prose::new("readable")
        .size(ProseSize::Full)
        .readable_text(true)
        .paragraph(
            "The pump sends its data every ten seconds. The server keeps each value for one day. After that, it keeps one value for each hour, so a year of data needs less than one megabyte.",
        )
        .code("curl https://pump.example/values?from=2026-08-01&to=2026-08-31&step=hour&format=csv --output august.csv");

    page(window, cx)
        .child(wide_example("Basic", basic))
        .child(wide_example("Elements", elements))
        .child(wide_example("Lists", lists))
        .child(wide_example("Table", table))
        .child(wide_example("Figure", figure))
        .child(wide_example("Components inside", components))
        .child(wide_example("Sizes", sizes))
        .child(wide_example("Readable lines", readable))
}
