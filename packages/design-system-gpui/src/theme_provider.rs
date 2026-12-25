use std::cell::RefCell;

use gpui::{
    AnyElement, App, Bounds, Element, ElementId, GlobalElementId, InspectorElementId, IntoElement,
    LayoutId, ParentElement, Pixels, RenderOnce, Styled, Window, div, relative,
};

use crate::theme::{Density, Theme, length};

thread_local! {
    static DENSITY: RefCell<Vec<Density>> = const { RefCell::new(Vec::new()) };
}

/// The density of the nearest provider around the element that renders now.
pub(crate) fn density() -> Option<Density> {
    DENSITY.with_borrow(|stack| stack.last().copied())
}

struct Scope;

impl Scope {
    fn enter(density: Density) -> Self {
        DENSITY.with_borrow_mut(|stack| stack.push(density));
        Self
    }
}

impl Drop for Scope {
    fn drop(&mut self) {
        DENSITY.with_borrow_mut(|stack| stack.pop());
    }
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
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx).with_density(self.density);
        scoped(
            theme.density,
            div()
                .text_size(length(theme.metrics.font_md.large))
                .line_height(relative(theme.metrics.line_height_normal))
                .children(self.children),
        )
    }
}

/// Sets the density for everything in `child`, without an element of its own in the layout.
pub(crate) fn scoped(density: Density, child: impl IntoElement) -> Scoped {
    Scoped {
        density,
        child: child.into_any_element(),
    }
}

/// Children render in any of the three phases, so each phase enters the scope.
pub(crate) struct Scoped {
    density: Density,
    child: AnyElement,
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
        let _scope = Scope::enter(self.density);
        (self.child.request_layout(window, cx), ())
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
        let _scope = Scope::enter(self.density);
        self.child.prepaint(window, cx);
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
        let _scope = Scope::enter(self.density);
        self.child.paint(window, cx);
    }
}
