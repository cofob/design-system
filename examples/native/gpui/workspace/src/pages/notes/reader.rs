use cofob_design_system::{
    Container, ContainerSize, ContentsItem, ContentsTracker, EmptyState, Gap, MarkdownHeading,
    NarrowSide, ScrollArea, SidePosition, Split, Stack, TableOfContents, markdown_headings,
};
use gpui::{AnyElement, App, IntoElement, ParentElement as _, Styled as _, div};

use crate::{components::rich_text, types::Note};

/// Shorter notes need no table of contents.
const MIN_HEADINGS: usize = 4;

/// The page of a note. It scrolls, and the table of contents follows it.
pub fn article(
    header: impl IntoElement,
    content: impl IntoElement,
    contents: &ContentsTracker,
) -> AnyElement {
    let article = Stack::new()
        .py_6()
        .gap(Gap::Lg)
        .child(header)
        .child(content);
    ScrollArea::new("note")
        .track_scroll(contents.scroll())
        .child(Container::new().size(ContainerSize::Default).child(article))
        .into_any_element()
}

pub fn reader(
    note: &Note,
    header: impl IntoElement,
    contents: &ContentsTracker,
    cx: &App,
) -> AnyElement {
    if note.body.trim().is_empty() {
        let empty =
            EmptyState::new("The note is empty").description("Select Edit to write the text.");
        return article(header, empty, contents);
    }
    let headings = markdown_headings(&note.body);
    let text = rich_text("text", &note.body, cx).tracker(contents);
    let article = article(header, text, contents);
    if headings.len() < MIN_HEADINGS {
        return article;
    }
    let side = div()
        .py_6()
        .pr_4()
        .child(TableOfContents::new("contents", nest(headings)).tracker(contents));
    Split::new("reader", side)
        .side_position(SidePosition::End)
        .side_width(208.)
        .narrow_side(NarrowSide::Hidden)
        .gap(Gap::None)
        .h_full()
        .child(article)
        .into_any_element()
}

/// Headings of level 3 go below the heading before them.
fn nest(headings: Vec<MarkdownHeading>) -> Vec<ContentsItem> {
    let mut items: Vec<ContentsItem> = Vec::new();
    for heading in headings {
        let item = ContentsItem::new(heading.id, heading.text);
        match items.pop() {
            Some(parent) if heading.level > 2 => items.push(parent.child(item)),
            last => {
                items.extend(last);
                items.push(item);
            }
        }
    }
    items
}
