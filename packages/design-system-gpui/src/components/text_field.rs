use gpui::{
    AnyElement, App, CursorStyle, Entity, Focusable as _, InteractiveElement as _, IntoElement,
    MouseButton, ParentElement as _, RenderOnce, Role, SharedString, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};
use gpui_kit::base::input::{InputAccessibility, InputBase, InputEditorStyle};

use crate::{
    components::{
        field::{Count, FieldProps, control_box, control_padding, field_props},
        text_state::TextFieldState,
    },
    focus_ring::focus_ring,
    theme::{Theme, color, length},
};

#[derive(Clone, Copy, Default, PartialEq)]
pub(crate) enum TextKind {
    #[default]
    Text,
    Search,
    Password {
        visible: bool,
    },
}

/// Single-line text input.
#[derive(IntoElement)]
pub struct TextField {
    state: Entity<TextFieldState>,
    pub(crate) props: FieldProps,
    pub(crate) kind: TextKind,
    placeholder: Option<SharedString>,
    leading: Option<AnyElement>,
    trailing: Option<AnyElement>,
    read_only: bool,
    show_count: bool,
}

field_props!(TextField);

impl TextField {
    pub fn new(state: &Entity<TextFieldState>) -> Self {
        Self {
            state: state.clone(),
            props: FieldProps::default(),
            kind: TextKind::default(),
            placeholder: None,
            leading: None,
            trailing: None,
            read_only: false,
            show_count: false,
        }
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = Some(placeholder.into());
        self
    }

    /// Content before the text, inside the field.
    pub fn leading(mut self, leading: impl IntoElement) -> Self {
        self.leading = Some(leading.into_any_element());
        self
    }

    /// Content after the text, inside the field.
    pub fn trailing(mut self, trailing: impl IntoElement) -> Self {
        self.trailing = Some(trailing.into_any_element());
        self
    }

    /// The text can be selected and copied, but not changed.
    pub fn read_only(mut self, read_only: bool) -> Self {
        self.read_only = read_only;
        self
    }

    /// Shows the number of characters. Set [`TextFieldState::max_length`] too.
    pub fn show_count(mut self, show_count: bool) -> Self {
        self.show_count = show_count;
        self
    }
}

impl RenderOnce for TextField {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let id = self.state.entity_id();
        let (input, max_length) = {
            let state = self.state.read(cx);
            (state.input.clone(), state.max_length)
        };
        let (read_only, disabled) = (self.read_only, self.props.is_disabled());
        let placeholder = self.placeholder.unwrap_or_default();
        let name = self.props.text_input_name();
        let kind = self.kind;
        input.update(cx, |input, cx| {
            input.set_disabled(disabled, cx);
            input.set_readonly(read_only, cx);
            let masked = kind == TextKind::Password { visible: false };
            if input.presentation().is_masked() != masked {
                input.set_masked(masked, window, cx);
            }
            input.set_clean_on_escape(kind == TextKind::Search);
            if *input.presentation().placeholder() != placeholder {
                input.set_placeholder(placeholder.clone(), window, cx);
            }
            input.set_editor_style(editor_style(&theme));
            input.set_accessibility(
                InputAccessibility::new(Some(match kind {
                    TextKind::Text => Role::TextInput,
                    TextKind::Search => Role::SearchInput,
                    TextKind::Password { .. } => Role::PasswordInput,
                }))
                .with_label(Some(name))
                .with_value_exposed(!masked)
                .with_placeholder((!placeholder.is_empty()).then_some(placeholder)),
            );
        });
        let focus = input.focus_handle(cx);
        // Like a text field on the web, it also shows the ring after a click.
        let ring = focus.is_focused(window);
        let count = max_length
            .filter(|_| self.show_count)
            .map(|max_length| Count {
                text: format!("{}/{max_length}", input.read(cx).value().chars().count()).into(),
                label: None,
            });

        let size = self.props.size;
        let frame = InputBase::new(("text-field", id))
            .semantic_owner(input.entity_id())
            .disabled(disabled);
        let control = control_box(frame, size, self.props.is_invalid(), disabled, &theme)
            .on_mouse_down(MouseButton::Left, {
                let focus = focus.clone();
                move |_, window, cx| {
                    // The text and the controls in the field handle their own clicks.
                    if !disabled && !window.default_prevented() {
                        window.prevent_default();
                        focus.focus(window, cx);
                    }
                }
            })
            .gap(length(theme.metrics.space_2))
            .px(length(theme.metrics.space_3))
            .py(length(control_padding(size, &theme)))
            .when(!disabled, |this| this.cursor(CursorStyle::IBeam))
            .children(self.leading)
            .child(div().flex_1().min_w_0().child(input))
            .children(self.trailing.map(|trailing| {
                // A button here does not make the field higher.
                div()
                    .flex_none()
                    .my(-length(control_padding(size, &theme)))
                    .child(trailing)
            }));

        self.props
            .field(Some(&focus))
            .count(count)
            .child(focus_ring(
                control,
                ring,
                length(theme.metrics.radius_md),
                &theme,
            ))
    }
}

pub(crate) fn editor_style(theme: &Theme) -> InputEditorStyle {
    let palette = theme.palette;
    InputEditorStyle {
        foreground: color(palette.text),
        muted_foreground: color(palette.text_subtle),
        selection: color(palette.accent_soft_hover),
        caret: color(palette.text),
        ..Default::default()
    }
}
