//! Shows the texts of the documentation.

use std::rc::Rc;

use cofob_design_system::{Code, Link, Prose, ProseItem, ProseList, ProseText};
use gpui::{App, SharedString, Window};

use crate::{
    docs::{Block, Item, Span},
    place::Place,
};

type Open = dyn Fn(Place, &mut Window, &mut App);

/// Opens a page of the gallery.
#[derive(Clone)]
pub struct Navigator(Rc<Open>);

impl Navigator {
    pub fn new(open: impl Fn(Place, &mut Window, &mut App) + 'static) -> Self {
        Self(Rc::new(open))
    }

    pub fn open(&self, place: Place, window: &mut Window, cx: &mut App) {
        (self.0)(place, window, cx);
    }

    pub fn link(&self, id: SharedString, label: impl Into<SharedString>, place: Place) -> Link {
        let navigator = self.clone();
        Link::new(id, label).on_click(move |_, window, cx| navigator.open(place, window, cx))
    }

    /// The spans of a text. The identifier is the start of the identifiers of the links.
    pub fn text(&self, id: &str, spans: &[Span]) -> ProseText {
        self.append(ProseText::default(), id, spans)
    }

    pub fn append(&self, text: ProseText, id: &str, spans: &[Span]) -> ProseText {
        spans.iter().enumerate().fold(text, |text, (index, span)| {
            let id = SharedString::from(format!("{id}-{index}"));
            let label = span.text.clone();
            if let Some(place) = span.component.as_deref().and_then(Place::component) {
                text.child(self.link(id, label, place))
            } else if let Some(url) = &span.url {
                text.child(external(id, label, url))
            } else if span.code {
                text.child(Code::new(label))
            } else {
                text.child(label)
            }
        })
    }

    fn list(&self, id: &str, items: &[Item]) -> ProseList {
        items
            .iter()
            .enumerate()
            .fold(ProseList::bulleted(), |list, (index, item)| {
                let id = format!("{id}-{index}");
                let content = ProseItem::new(self.text(&id, &item.content));
                list.item(if item.items.is_empty() {
                    content
                } else {
                    content.list(self.list(&id, &item.items))
                })
            })
    }

    pub fn blocks(&self, blocks: &[Block]) -> Prose {
        let prose = Prose::new("blocks");
        blocks
            .iter()
            .enumerate()
            .fold(prose, |prose, (index, block)| {
                let id = format!("block-{index}");
                match block {
                    Block::Heading { content } => prose.heading(2, self.text(&id, content)),
                    Block::Paragraph { content } => prose.paragraph(self.text(&id, content)),
                    Block::List { items } => prose.list(self.list(&id, items)),
                    Block::Code { code } => prose.child(code.block(SharedString::from(id))),
                }
            })
    }
}

/// A link that opens the browser.
pub fn external(id: impl Into<SharedString>, label: impl Into<SharedString>, url: &str) -> Link {
    Link::new(id.into(), label)
        .href(url.to_string())
        .external(true)
}
