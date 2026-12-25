//! Values that an element passes to everything in it.

use std::{cell::RefCell, rc::Rc};

use gpui::{
    AnyElement, App, Bounds, Element, ElementId, GlobalElementId, InspectorElementId, IntoElement,
    LayoutId, ParentElement, Pixels, RenderOnce, TextStyleRefinement, Window, div, relative,
};

use crate::{
    components::{
        app_shell::AppShellWidth, button_group::GroupPlace, field::FieldPlace, selectable::Runs,
        table_selection::Selection,
    },
    theme::{Density, length},
};

#[derive(Clone, Default)]
pub(crate) struct Values {
    pub(crate) density: Option<Density>,
    /// The place of a button in an attached group.
    pub(crate) group: Option<GroupPlace>,
    pub(crate) shell_width: AppShellWidth,
    pub(crate) field: FieldPlace,
    /// Everything in a disabled [`crate::Fieldset`] is disabled.
    pub(crate) disabled: bool,
    /// The [`crate::Field`] around the control has an error.
    pub(crate) invalid: bool,
    /// The element is in a popup, which is above the page.
    pub(crate) popup: bool,
    /// The [`crate::Tooltip`] around the element takes the place of its own one.
    pub(crate) tooltip: bool,
    /// The element is on a line of text.
    pub(crate) inline: bool,
    /// The element is in a table, which has a frame.
    pub(crate) table: bool,
    /// The element fills a panel, which has a frame.
    pub(crate) panel_body: bool,
    /// The element is at the bottom of a panel.
    pub(crate) panel_footer: bool,
    /// The element is in the header of a shell that has a sidebar.
    pub(crate) beside_sidebar: bool,
    /// The sidebar has the header next to it in a narrow window.
    pub(crate) beside_header: bool,
    /// The [`crate::TableSelection`] around the table.
    pub(crate) selection: Option<Rc<Selection>>,
    /// The element is in a long text, where links have a line.
    pub(crate) prose: bool,
    /// The paragraph that a person can select, with all of its text.
    pub(crate) runs: Option<Runs>,
}

thread_local! {
    static VALUES: RefCell<Vec<Values>> = const { RefCell::new(Vec::new()) };
}

/// The values around the element that renders now.
pub(crate) fn values() -> Values {
    VALUES
        .with_borrow(|stack| stack.last().cloned())
        .unwrap_or_default()
}

/// Changes the density of its children.
#[derive(IntoElement, Default)]
pub struct ThemeProvider {
    density: Option<Density>,
    children: Vec<AnyElement>,
}

impl ThemeProvider {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn density(mut self, density: Density) -> Self {
        self.density = Some(density);
        self
    }
}

impl ParentElement for ThemeProvider {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for ThemeProvider {
    fn render(self, _: &mut Window, _: &mut App) -> impl IntoElement {
        let content = div().children(self.children);
        match self.density {
            Some(density) => DensityExt::density(content, density).into_any_element(),
            None => content.into_any_element(),
        }
    }
}

/// Changes the density of any element and of everything in it.
pub trait DensityExt: IntoElement + Sized {
    fn density(self, density: Density) -> Scoped {
        scoped(self, move |values| values.density = Some(density))
    }
}

impl<E: IntoElement> DensityExt for E {}

/// Changes the values for everything in `child`, without an element of its own in the layout.
pub(crate) fn scoped(child: impl IntoElement, change: impl Fn(&mut Values) + 'static) -> Scoped {
    Scoped {
        change: Box::new(change),
        child: child.into_any_element(),
    }
}

/// An element with its own density.
pub struct Scoped {
    change: Box<dyn Fn(&mut Values)>,
    child: AnyElement,
}

impl Scoped {
    /// Children render in any of the three phases, so each phase enters the scope.
    fn enter<R>(
        &mut self,
        window: &mut Window,
        run: impl FnOnce(&mut AnyElement, &mut Window) -> R,
    ) -> R {
        struct Leave;
        impl Drop for Leave {
            fn drop(&mut self) {
                VALUES.with_borrow_mut(|stack| stack.pop());
            }
        }

        let outer = values();
        let mut inner = outer.clone();
        (self.change)(&mut inner);
        let text_style = inner
            .density
            .filter(|_| inner.density != outer.density)
            .map(|density| TextStyleRefinement {
                font_size: Some(length(density.metrics().font_md.large).into()),
                line_height: Some(relative(density.metrics().line_height_normal)),
                ..Default::default()
            });
        VALUES.with_borrow_mut(|stack| stack.push(inner));
        let _leave = Leave;
        window.with_text_style(text_style, |window| run(&mut self.child, window))
    }
}

impl Element for Scoped {
    type RequestLayoutState = ();
    type PrepaintState = ();

    fn id(&self) -> Option<ElementId> {
        None
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        window: &mut Window,
        cx: &mut App,
    ) -> (LayoutId, ()) {
        let id = self.enter(window, |child, window| child.request_layout(window, cx));
        (id, ())
    }

    fn prepaint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        _: Bounds<Pixels>,
        _: &mut (),
        window: &mut Window,
        cx: &mut App,
    ) {
        self.enter(window, |child, window| child.prepaint(window, cx));
    }

    fn paint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        _: Bounds<Pixels>,
        _: &mut (),
        _: &mut (),
        window: &mut Window,
        cx: &mut App,
    ) {
        self.enter(window, |child, window| child.paint(window, cx));
    }
}
