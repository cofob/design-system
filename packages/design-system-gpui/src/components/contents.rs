//! The places of the headings in an area that scrolls.

use std::{cell::RefCell, collections::HashMap, rc::Rc};

use gpui::{
    AnyElement, IntoElement, ParentElement as _, Pixels, ScrollHandle, SharedString, Styled as _,
    canvas, div, point, px,
};

/// A heading is current when it is above this part of the area.
const LINE: f32 = 0.3;

/// Connects the headings of a [`crate::Prose`] or a `Markdown` with a [`crate::TableOfContents`].
#[derive(Clone, Default)]
pub struct ContentsTracker {
    scroll: ScrollHandle,
    state: Rc<RefCell<State>>,
}

#[derive(Default)]
struct State {
    /// The distance from the start of the content.
    places: HashMap<SharedString, Pixels>,
    /// The section that a person opened. It can be too near to the end to reach the line.
    requested: Option<SharedString>,
}

impl ContentsTracker {
    pub fn new() -> Self {
        Self::default()
    }

    /// The scroll position. Give it to the [`crate::ScrollArea`] around the headings.
    pub fn scroll(&self) -> &ScrollHandle {
        &self.scroll
    }

    /// Follows the place of any element. The headings of a [`crate::Prose`] do it themselves.
    pub fn section(&self, id: impl Into<SharedString>, element: impl IntoElement) -> AnyElement {
        div()
            .relative()
            .child(self.marker(id.into()))
            .child(element)
            .into_any_element()
    }

    /// An invisible element that reports the place of its parent.
    pub(crate) fn marker(&self, id: SharedString) -> impl IntoElement + use<> {
        let tracker = self.clone();
        canvas(
            move |bounds, _, _| {
                let scroll = &tracker.scroll;
                let place = bounds.top() - scroll.bounds().top() - scroll.offset().y;
                tracker.state.borrow_mut().places.insert(id, place);
            },
            |_, (), _, _| {},
        )
        .absolute()
        .inset_0()
    }

    /// Scrolls to the section.
    pub fn scroll_to(&self, id: &SharedString) {
        let mut state = self.state.borrow_mut();
        let Some(place) = state.places.get(id).copied() else {
            return;
        };
        state.requested = Some(id.clone());
        let y = (-place).clamp(-self.scroll.max_offset().y, px(0.));
        self.scroll.set_offset(point(self.scroll.offset().x, y));
    }

    /// The section that the person reads, or nothing before the first one.
    pub(crate) fn active(&self, ids: &[SharedString]) -> Option<SharedString> {
        let mut state = self.state.borrow_mut();
        let height = self.scroll.bounds().size.height;
        let offset = -self.scroll.offset().y;
        let passed = ids.iter().rposition(|id| {
            let place = state.places.get(id);
            place.is_some_and(|place| *place <= offset + height * LINE)
        });
        let at_end = offset + px(2.) >= self.scroll.max_offset().y;
        if !at_end {
            state.requested = None;
            return passed.map(|index| ids[index].clone());
        }
        let requested = state
            .requested
            .as_ref()
            .and_then(|requested| ids.iter().position(|id| id == requested))
            .filter(|index| Some(*index) >= passed || offset <= px(0.));
        let scrolled = offset > px(0.);
        let last = (scrolled && !ids.is_empty()).then(|| ids.len() - 1);
        let index = requested.or(last).or(passed);
        index.map(|index| ids[index].clone())
    }

    /// Whether any of the sections is on the page.
    pub(crate) fn knows(&self, ids: &[SharedString]) -> bool {
        let state = self.state.borrow();
        ids.iter().any(|id| state.places.contains_key(id))
    }
}
