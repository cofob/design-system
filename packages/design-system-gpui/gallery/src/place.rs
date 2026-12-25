use gpui::SharedString;

use crate::{
    docs::{Component, Docs, Group, Progress, docs},
    pages::PAGES,
};

/// A page of the gallery.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Place {
    Start,
    Installation,
    Rules,
    Foundations,
    Accessibility,
    Examples,
    /// The page of a component, by its identifier.
    Component(&'static str),
}

/// The pages that are not for one component.
const DOCUMENTS: [(Place, &str); 6] = [
    (Place::Start, "Start"),
    (Place::Installation, "Installation"),
    (Place::Rules, "Rules"),
    (Place::Foundations, "Foundations"),
    (Place::Accessibility, "Accessibility"),
    (Place::Examples, "Examples"),
];

/// The name and the place of a page.
pub type PageLink = (SharedString, Place);

/// The pages that have content.
pub fn documents() -> Vec<PageLink> {
    let Some(docs) = docs() else {
        return Vec::new();
    };
    DOCUMENTS
        .into_iter()
        .filter(|(place, _)| *place != Place::Examples || !docs.examples.is_empty())
        .map(|(place, label)| (label.into(), place))
        .collect()
}

fn link(component: &'static Component) -> PageLink {
    let place = Place::Component(component.slug.as_str());
    (component.name.clone(), place)
}

fn is_done(component: &Component) -> bool {
    component.states[0].state == Progress::Done
}

/// The components that the package does not have.
pub fn missing() -> Vec<PageLink> {
    let components = docs().into_iter().flat_map(Docs::components);
    components
        .filter(|component| !is_done(component))
        .map(link)
        .collect()
}

/// The components of the package in their groups.
pub fn components() -> Vec<(SharedString, Vec<PageLink>)> {
    if let Some(docs) = docs() {
        let links = |group: &'static Group| {
            let components = group.components.iter();
            components
                .filter(|component| is_done(component))
                .map(link)
                .collect()
        };
        return docs
            .groups
            .iter()
            .map(|group| (group.title.clone(), links(group)))
            .collect();
    }
    PAGES
        .chunk_by(|one, other| one.category == other.category)
        .map(|pages| {
            let links = pages
                .iter()
                .map(|page| (page.title.into(), Place::Component(page.id)));
            (pages[0].category.into(), links.collect())
        })
        .collect()
}

impl Place {
    /// Finds a page by its identifier.
    pub fn find(id: &str) -> Option<Self> {
        let components = components().into_iter().flat_map(|(_, links)| links);
        documents()
            .into_iter()
            .chain(components)
            .chain(missing())
            .map(|(_, place)| place)
            .find(|place| place.id() == id)
    }

    /// The page of the component with this name.
    pub fn component(name: &str) -> Option<Self> {
        let component = docs()?.components().find(|other| other.name == name)?;
        Some(Self::Component(component.slug.as_str()))
    }

    /// The first page of the list.
    pub fn first() -> Self {
        if docs().is_some() {
            Self::Start
        } else {
            Self::Component(PAGES[0].id)
        }
    }

    /// The title of a page that is not for one component.
    pub fn title(self) -> Option<&'static str> {
        let document = DOCUMENTS.iter().find(|(place, _)| *place == self);
        document.map(|(_, title)| *title)
    }

    pub fn id(self) -> &'static str {
        match self {
            Self::Start => "start",
            Self::Installation => "installation",
            Self::Rules => "rules",
            Self::Foundations => "foundations",
            Self::Accessibility => "accessibility",
            Self::Examples => "examples",
            Self::Component(id) => id,
        }
    }
}
