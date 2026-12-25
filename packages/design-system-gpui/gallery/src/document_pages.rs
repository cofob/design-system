//! The pages that are not for one component.

use cofob_design_system::{
    Code, Gap, Heading, HeadingSize, Inline, Prose, Stack, Swatch, Table, TableCell, TableColumn,
    TableRow, Text, Theme, color, length, tokens::FontSize,
};
use gpui::{
    AnyElement, App, IntoElement as _, ParentElement as _, SharedString, Styled as _, Window, div,
    rems,
};

use crate::{
    docs::{Docs, TokenGroup},
    place::{PageLink, components, missing},
    text::{Navigator, external},
};

/// A title with its content.
fn section(text: impl Into<SharedString>, content: impl gpui::IntoElement) -> AnyElement {
    let text = text.into();
    let title = Heading::new(text.clone())
        .id(format!("title of {text}"))
        .level(2)
        .size(HeadingSize::Md);
    Stack::new()
        .gap(Gap::Sm)
        .child(title)
        .child(content)
        .into_any_element()
}

pub fn start(docs: &Docs, navigator: &Navigator) -> Vec<AnyElement> {
    let description = navigator.text("description", &docs.description);
    let list = |title: SharedString, links: Vec<PageLink>| {
        let links = links
            .into_iter()
            .map(|(name, place)| navigator.link(format!("component-{name}").into(), name, place));
        section(title, Inline::new().children(links))
    };
    let mut parts = vec![
        Prose::new("description")
            .paragraph(description)
            .into_any_element(),
    ];
    parts.extend(
        components()
            .into_iter()
            .map(|(group, links)| list(group, links)),
    );
    parts.push(list("Not available on gpui".into(), missing()));
    parts
}

pub fn foundations(docs: &Docs, window: &Window, cx: &App) -> Vec<AnyElement> {
    let theme = Theme::current(window, cx);
    let colors = theme.palette.colors();
    let color_tables = docs.foundations.colors.iter().map(|group| {
        let rows = group.tokens.iter().filter_map(|token| {
            let (_, value) = colors.iter().find(|(name, _)| token.name == *name)?;
            // Without the alpha channel if the color has none.
            let text = match value & 0xFF {
                0xFF => format!("#{:06x}", value >> 8),
                _ => format!("#{value:08x}"),
            };
            Some(
                TableRow::new()
                    .cell(name(&token.name))
                    .cell(TableCell::element(
                        Swatch::new([color(*value)], text).id(token.name.clone()),
                    ))
                    .cell(token.r#use.clone()),
            )
        });
        table(
            group,
            [TableColumn::new("Value").width(rems(9.)), "Use".into()],
            rows,
        )
    });
    let fonts = theme.metrics.fonts();
    let values = theme.metrics.values();
    let size_tables = docs.foundations.sizes.iter().map(|group| {
        let rows = group.tokens.iter().filter_map(|token| {
            let font = fonts.iter().find(|(name, _)| token.name == *name);
            let value = values.iter().find(|(name, _)| token.name == *name);
            let (text, sample) = match (font, value) {
                (Some((_, size)), _) => font_sample(*size),
                (_, Some((name, value))) => size_sample(name, *value, &theme),
                _ => return None,
            };
            Some(
                TableRow::new()
                    .cell(name(&token.name))
                    .cell(text)
                    .cell(TableCell::element(sample)),
            )
        });
        table(
            group,
            [TableColumn::new("Value").width(rems(9.)), "Example".into()],
            rows,
        )
    });
    color_tables.chain(size_tables).collect()
}

fn name(name: &SharedString) -> TableCell {
    TableCell::element(Code::new(name.clone()))
}

fn table(
    group: &TokenGroup,
    columns: [TableColumn; 2],
    rows: impl Iterator<Item = TableRow>,
) -> AnyElement {
    let [value, other] = columns;
    let table = Table::new(group.title.clone(), group.title.clone())
        .striped(false)
        .column(TableColumn::new("Token").width(rems(15.)).row_header())
        .column(value)
        .column(other)
        .body(rows.collect::<Vec<_>>());
    section(group.title.clone(), table)
}

fn font_sample(FontSize { small, large }: FontSize) -> (String, AnyElement) {
    let text = if small == large {
        format!("{small} px")
    } else {
        format!("{small}–{large} px")
    };
    let sample = div().text_size(length(large)).child("Ag");
    (text, sample.into_any_element())
}

fn size_sample(name: &str, value: f32, theme: &Theme) -> (String, AnyElement) {
    let fill = color(theme.palette.accent);
    if name.starts_with("line_height") {
        return (value.to_string(), gpui::Empty.into_any_element());
    }
    let sample = div().h(length(8.)).w(length(value)).bg(fill);
    let sample = if name.starts_with("radius") {
        let size = length(40.);
        sample.size(size).rounded(length(value.min(20.)))
    } else {
        sample
    };
    (format!("{value} px"), sample.into_any_element())
}

pub fn examples(docs: &Docs) -> Vec<AnyElement> {
    docs.examples
        .iter()
        .map(|app| {
            let content = Stack::new()
                .gap(Gap::Xs)
                .child(Text::new(app.description.clone()).id(format!("about {}", app.id)))
                .child(external(app.id.clone(), "Source code", &app.url));
            section(app.title.clone(), content)
        })
        .collect()
}
