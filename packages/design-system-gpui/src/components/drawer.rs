use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, IntoElement, ParentElement, RenderOnce, SharedString, Window,
    accesskit::HasPopup,
};

use crate::components::{
    modal::{Modal, ModalContent, ModalPlace, keyed_focus, modal, modal_content, with_trigger},
    open_state::{OpenProps, OpenState, open_props},
    tooltip::Side,
    trigger::{Opens, Trigger},
};

/// A panel at a side of the window, for example with filters or details.
#[derive(IntoElement)]
pub struct Drawer {
    id: ElementId,
    title: SharedString,
    description: Option<SharedString>,
    trigger: Option<Trigger>,
    opening: OpenProps,
    side: Side,
    close_label: SharedString,
    /// The largest width at the left and the right side.
    pub(crate) width: f32,
    footer: Vec<AnyElement>,
    children: Vec<AnyElement>,
}

open_props!(Drawer);

impl Drawer {
    pub fn new(id: impl Into<ElementId>, title: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            description: None,
            trigger: None,
            opening: OpenProps::default(),
            side: Side::Right,
            close_label: "Close drawer".into(),
            width: 448.,
            footer: Vec::new(),
            children: Vec::new(),
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The button that opens the drawer.
    pub fn trigger(mut self, trigger: impl Into<Trigger>) -> Self {
        self.trigger = Some(trigger.into());
        self
    }

    /// The default is the right side.
    pub fn side(mut self, side: Side) -> Self {
        self.side = side;
        self
    }

    /// The name of the button in the corner.
    pub fn close_label(mut self, label: impl Into<SharedString>) -> Self {
        self.close_label = label.into();
        self
    }

    /// An element below the content, for example a button with [`crate::close_dialog`].
    pub fn footer(mut self, element: impl IntoElement) -> Self {
        self.footer.push(element.into_any_element());
        self
    }
}

impl ParentElement for Drawer {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Drawer {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let state = OpenState::keyed(&self.id, self.opening, window, cx);
        let close = keyed_focus(&self.id, "close-focus", window, cx);
        let (open, _) = OpenState::sync(&state, &close, window, cx);
        let trigger = self.trigger.map(|trigger| {
            trigger.render(
                &self.id,
                Opens {
                    popup: Some(HasPopup::Dialog),
                    open,
                    shortcut: None,
                    on_press: Rc::new(OpenState::toggle(&state)),
                },
            )
        });
        let layer = open.then(|| {
            let content = modal_content(
                ModalContent {
                    id: self.id.clone(),
                    title: self.title.clone(),
                    description: self.description.clone(),
                    close: Some((self.close_label, close)),
                    header_line: true,
                    children: self.children,
                    error: None,
                    footer: self.footer,
                },
                window,
                cx,
            );
            modal(
                Modal {
                    id: self.id.clone(),
                    label: self.title,
                    description: self.description,
                    state,
                    place: match self.side {
                        Side::Top => ModalPlace::Above,
                        Side::Right => ModalPlace::Right,
                        Side::Bottom => ModalPlace::Below,
                        Side::Left => ModalPlace::Left,
                    },
                    size: (self.width, 512.),
                    alert: false,
                },
                content,
                window,
                cx,
            )
        });
        with_trigger(self.id, trigger, layer)
    }
}
