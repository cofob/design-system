use gpui::{App, Entity, IntoElement, RenderOnce, SharedString, Window};

use crate::{
    components::{
        field::{FieldProps, field_props},
        input_action::{InputAction, input_action},
        text_field::{TextField, TextKind},
        text_state::TextFieldState,
    },
    icons,
};

/// Input for a secret, with a button that shows it.
#[derive(IntoElement)]
pub struct PasswordInput {
    state: Entity<TextFieldState>,
    props: FieldProps,
    toggle_label: SharedString,
}

field_props!(PasswordInput);

impl PasswordInput {
    pub fn new(state: &Entity<TextFieldState>) -> Self {
        Self {
            state: state.clone(),
            props: FieldProps::default(),
            toggle_label: "Show password".into(),
        }
    }

    pub fn toggle_label(mut self, label: impl Into<SharedString>) -> Self {
        self.toggle_label = label.into();
        self
    }
}

impl RenderOnce for PasswordInput {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let id = self.state.entity_id();
        let state = window.use_keyed_state(("password-visible", id), cx, |_, _| false);
        let visible = *state.read(cx);
        let toggle = input_action(
            InputAction {
                id: ("password-toggle", id).into(),
                label: self.toggle_label,
                icon: if visible { icons::EYE_OFF } else { icons::EYE },
                pressed: Some(visible),
                disabled: self.props.is_disabled(),
                size: self.props.size,
                icon_size: None,
            },
            move |_, cx| {
                state.update(cx, |visible, cx| {
                    *visible = !*visible;
                    cx.notify();
                })
            },
            window,
            cx,
        );
        let mut field = TextField::new(&self.state).trailing(toggle);
        field.props = self.props;
        field.kind = TextKind::Password { visible };
        field
    }
}
