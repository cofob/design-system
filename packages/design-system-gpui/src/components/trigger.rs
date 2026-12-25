//! The element that opens a dialog, a popover, or a menu.

use gpui::{AnyElement, ElementId, IntoElement as _, SharedString, accesskit::HasPopup};

use crate::{Button, ButtonVariant, IconButton, components::open_state::Handler};

/// The button that opens something. A text gives a secondary button.
pub struct Trigger(Kind);

enum Kind {
    Text(SharedString),
    Button(Box<Button>),
    Icon(Box<IconButton>),
}

impl From<&'static str> for Trigger {
    fn from(text: &'static str) -> Self {
        Self(Kind::Text(text.into()))
    }
}

impl From<String> for Trigger {
    fn from(text: String) -> Self {
        Self(Kind::Text(text.into()))
    }
}

impl From<SharedString> for Trigger {
    fn from(text: SharedString) -> Self {
        Self(Kind::Text(text))
    }
}

impl From<Button> for Trigger {
    fn from(button: Button) -> Self {
        Self(Kind::Button(Box::new(button)))
    }
}

impl From<IconButton> for Trigger {
    fn from(button: IconButton) -> Self {
        Self(Kind::Icon(Box::new(button)))
    }
}

/// What a button opens.
pub(crate) struct Opens {
    /// A popover has none.
    pub(crate) popup: Option<HasPopup>,
    pub(crate) open: bool,
    /// The keys that do the same.
    pub(crate) shortcut: Option<SharedString>,
    pub(crate) on_press: Handler,
}

impl Trigger {
    pub(crate) fn name(&self) -> SharedString {
        match &self.0 {
            Kind::Text(text) => text.clone(),
            Kind::Button(button) => button.name(),
            Kind::Icon(button) => button.name(),
        }
    }

    pub(crate) fn render(self, id: &ElementId, opens: Opens) -> AnyElement {
        match self.0 {
            Kind::Text(text) => Button::new((id.clone(), "trigger"), text)
                .variant(ButtonVariant::Secondary)
                .opens(opens)
                .into_any_element(),
            Kind::Button(button) => button.opens(opens).into_any_element(),
            Kind::Icon(button) => button.opens(opens).into_any_element(),
        }
    }
}
