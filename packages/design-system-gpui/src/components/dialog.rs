use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, IntoElement, ParentElement, RenderOnce, SharedString, Window,
    accesskit::HasPopup,
};

use crate::{
    components::{
        modal::{Modal, ModalContent, ModalPlace, keyed_focus, modal, modal_content, with_trigger},
        open_state::{OpenProps, OpenState, open_props},
        trigger::{Opens, Trigger},
    },
    theme::{Size, length},
};

/// Content above the window that the person reads or answers before other work. To ask for one decision, use a
/// [`crate::ConfirmDialog`].
#[derive(IntoElement)]
pub struct Dialog {
    id: ElementId,
    title: SharedString,
    description: Option<SharedString>,
    trigger: Option<Trigger>,
    opening: OpenProps,
    size: Size,
    full_screen_on_mobile: bool,
    close_label: SharedString,
    footer: Vec<AnyElement>,
    children: Vec<AnyElement>,
}

open_props!(Dialog);

impl Dialog {
    pub fn new(id: impl Into<ElementId>, title: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            description: None,
            trigger: None,
            opening: OpenProps::default(),
            size: Size::default(),
            full_screen_on_mobile: false,
            close_label: "Close dialog".into(),
            footer: Vec::new(),
            children: Vec::new(),
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The button that opens the dialog.
    pub fn trigger(mut self, trigger: impl Into<Trigger>) -> Self {
        self.trigger = Some(trigger.into());
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    /// Fills a window that is as narrow as a phone.
    pub fn full_screen_on_mobile(mut self, full_screen: bool) -> Self {
        self.full_screen_on_mobile = full_screen;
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

impl ParentElement for Dialog {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Dialog {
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
                    header_line: false,
                    children: self.children,
                    error: None,
                    footer: self.footer,
                },
                window,
                cx,
            );
            let narrow = window.viewport_size().width < length(640.).to_pixels(window.rem_size());
            let width = match self.size {
                Size::Sm => 416.,
                Size::Md => 576.,
                Size::Lg => 896.,
            };
            modal(
                Modal {
                    id: self.id.clone(),
                    label: self.title,
                    description: self.description,
                    state,
                    place: if narrow && self.full_screen_on_mobile {
                        ModalPlace::Full
                    } else {
                        ModalPlace::Center
                    },
                    size: (width, 768.),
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
