use gpui::{App, Entity, IntoElement, RenderOnce, SharedString, Window};

use crate::{
    components::{
        field::{FieldProps, field_props},
        input_action::{InputAction, input_action},
        text_field::{TextField, TextKind},
        text_state::TextFieldState,
    },
    icon::Icon,
    icons,
    theme::Theme,
};

/// Input for a search. Escape and a button clear the text.
#[derive(IntoElement)]
pub struct SearchField {
    state: Entity<TextFieldState>,
    props: FieldProps,
    placeholder: SharedString,
    clear_label: SharedString,
}

field_props!(SearchField);

impl SearchField {
    pub fn new(state: &Entity<TextFieldState>) -> Self {
        Self {
            state: state.clone(),
            props: FieldProps::default(),
            placeholder: SharedString::default(),
            clear_label: "Clear search".into(),
        }
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = placeholder.into();
        self
    }

    pub fn clear_label(mut self, label: impl Into<SharedString>) -> Self {
        self.clear_label = label.into();
        self
    }
}

impl RenderOnce for SearchField {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let icon = Theme::current(window, cx).metrics.icon_4_5;
        let mut field = TextField::new(&self.state)
            .placeholder(self.placeholder)
            .leading(Icon::new(icons::SEARCH).size(icon));
        if !self.props.is_disabled() && !self.state.read(cx).value(cx).is_empty() {
            let id = self.state.entity_id();
            let state = self.state.clone();
            field = field.trailing(input_action(
                InputAction {
                    id: ("search-clear", id).into(),
                    label: self.clear_label,
                    icon: icons::CROSS,
                    pressed: None,
                    disabled: false,
                    size: self.props.size,
                    icon_size: None,
                },
                move |window, cx| {
                    state.update(cx, |state, cx| {
                        state.input.update(cx, |input, cx| input.clean(window, cx));
                        state.focus(window, cx);
                    });
                },
                window,
                cx,
            ));
        }
        field.props = self.props;
        field.kind = TextKind::Search;
        field
    }
}
