use cofob_design_system::{Heading, HeadingSize, Inline, Prose, ProseList, ProseText, TextPart};
use gpui::{AnyElement, AnyView, IntoElement as _, ParentElement as _};

use crate::{
    docs::{Component, Docs, Progress},
    place::Place,
    text::{Navigator, external},
};

/// The texts above the examples.
fn introduction(component: &Component, navigator: &Navigator) -> Prose {
    let [state] = &component.states;
    let mut prose = Prose::new("introduction");
    prose = prose.paragraph(navigator.text("description", &component.description));
    match state.state {
        Progress::Done => {}
        Progress::Planned => {
            prose = prose.paragraph(TextPart::new("Not in the package yet.").strong())
        }
        Progress::None => {
            let start = ProseText::new(TextPart::new("Not available on gpui. ").strong());
            prose = prose.paragraph(navigator.append(start, "reason", &state.reason));
        }
    }
    if state.state == Progress::None {
        return prose;
    }
    if !component.r#use.is_empty() {
        prose = prose.paragraph(navigator.text("use", &component.r#use));
    }
    if !component.instead.is_empty() {
        let list = component.instead.iter().enumerate().fold(
            ProseList::bulleted(),
            |list, (index, other)| {
                let id = format!("instead-{index}");
                let name = other.component.clone();
                let text = match Place::component(&name) {
                    Some(place) => ProseText::new(navigator.link(id.clone().into(), name, place)),
                    None => ProseText::new(name),
                };
                list.item(navigator.append(text.child(" for "), &id, &other.content))
            },
        );
        prose = prose.paragraph("Instead, use:").list(list);
    }
    if !state.note.is_empty() {
        prose = prose.paragraph(navigator.text("note", &state.note));
    }
    let names: Vec<_> = state
        .names
        .iter()
        .filter(|name| **name != component.name)
        .collect();
    if !names.is_empty() {
        let text = names.iter().enumerate().fold(
            ProseText::new("Name in the package: "),
            |text, (index, name)| {
                let text = if index > 0 { text.child(", ") } else { text };
                text.child(cofob_design_system::Code::new((*name).clone()))
            },
        );
        prose = prose.paragraph(text);
    }
    prose
}

fn title(text: &'static str) -> AnyElement {
    Heading::new(text)
        .id(text)
        .level(2)
        .size(HeadingSize::Md)
        .into_any_element()
}

/// The parts of the page under its title. `examples` is the page with the live examples.
pub fn component_page(
    docs: &Docs,
    component: &Component,
    examples: Option<AnyView>,
    navigator: &Navigator,
) -> Vec<AnyElement> {
    let mut parts = vec![introduction(component, navigator).into_any_element()];
    if let Some(examples) = examples {
        parts.extend([title("Examples"), examples.into_any_element()]);
    }
    if let Some(api) = &component.api {
        parts.extend([
            title("API"),
            api.block("api").label("API").into_any_element(),
        ]);
    }
    let page = format!("{}/components/{}/", docs.site, component.slug);
    parts.push(
        Inline::new()
            .child(external("site", "Page on the site", &page))
            .children(
                component
                    .source
                    .as_ref()
                    .map(|source| external("source", "Source code of the examples", source)),
            )
            .into_any_element(),
    );
    parts
}
