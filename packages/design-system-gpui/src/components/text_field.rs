use gpui::{
    AnyElement, App, AppContext as _, Context, CursorStyle, Entity, EventEmitter, FocusHandle,
    Focusable, InteractiveElement as _, IntoElement, MouseButton, ParentElement as _, RenderOnce,
    Role, SharedString, Styled as _, Subscription, Window, div, prelude::FluentBuilder as _, px,
};
use gpui_kit::base::input::{
    InputAccessibility, InputBase, InputEditorStyle, InputEvent, InputState,
};

use crate::{
    components::field::{FieldMessage, field_label},
    focus_ring::focus_ring,
    theme::{Density, Size, Theme, color, length},
    theme_provider::scoped,
};

/// What happened in a [`TextField`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TextFieldEvent {
    Change,
    /// Enter was pressed.
    Submit,
    Focus,
    Blur,
}

/// The text of a [`TextField`]. Subscribe to it for [`TextFieldEvent`].
pub struct TextFieldState {
    input: Entity<InputState>,
    max_length: Option<usize>,
    _events: Subscription,
}

impl EventEmitter<TextFieldEvent> for TextFieldState {}

impl TextFieldState {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let input = cx.new(|cx| InputState::new(window, cx));
        let events = cx.subscribe(&input, |_, _, event: &InputEvent, cx| {
            cx.emit(match event {
                InputEvent::Change => TextFieldEvent::Change,
                InputEvent::PressEnter { .. } => TextFieldEvent::Submit,
                InputEvent::Focus => TextFieldEvent::Focus,
                InputEvent::Blur => TextFieldEvent::Blur,
            });
            cx.notify();
        });
        Self {
            input,
            max_length: None,
            _events: events,
        }
    }

    pub fn default_value(
        self,
        value: impl Into<SharedString>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self {
        let value: SharedString = value.into();
        self.input
            .update(cx, |input, cx| input.set_value(value, window, cx));
        self
    }

    /// The longest text in characters.
    pub fn max_length(mut self, max_length: usize, cx: &mut Context<Self>) -> Self {
        self.max_length = Some(max_length);
        self.input.update(cx, |input, cx| {
            input.set_validator(move |text, _| text.chars().count() <= max_length, cx);
        });
        self
    }

    pub fn value(&self, cx: &App) -> SharedString {
        self.input.read(cx).value()
    }

    pub fn set_value(
        &mut self,
        value: impl Into<SharedString>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        let value: SharedString = value.into();
        self.input
            .update(cx, |input, cx| input.set_value(value, window, cx));
        cx.notify();
    }

    pub fn focus(&self, window: &mut Window, cx: &mut App) {
        self.input.update(cx, |input, cx| input.focus(window, cx));
    }
}

impl Focusable for TextFieldState {
    fn focus_handle(&self, cx: &App) -> FocusHandle {
        self.input.focus_handle(cx)
    }
}

/// Single-line text input.
#[derive(IntoElement)]
pub struct TextField {
    state: Entity<TextFieldState>,
    label: Option<SharedString>,
    accessibility_label: Option<SharedString>,
    placeholder: Option<SharedString>,
    hint: Option<SharedString>,
    error: Option<SharedString>,
    leading: Option<AnyElement>,
    trailing: Option<AnyElement>,
    size: Size,
    density: Option<Density>,
    required: bool,
    disabled: bool,
    show_count: bool,
}

impl TextField {
    pub fn new(state: &Entity<TextFieldState>) -> Self {
        Self {
            state: state.clone(),
            label: None,
            accessibility_label: None,
            placeholder: None,
            hint: None,
            error: None,
            leading: None,
            trailing: None,
            size: Size::default(),
            density: None,
            required: false,
            disabled: false,
            show_count: false,
        }
    }

    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The name for screen readers. The default is the label.
    pub fn accessibility_label(mut self, label: impl Into<SharedString>) -> Self {
        self.accessibility_label = Some(label.into());
        self
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = Some(placeholder.into());
        self
    }

    pub fn hint(mut self, hint: impl Into<SharedString>) -> Self {
        self.hint = Some(hint.into());
        self
    }

    /// Shows this text in place of the hint and marks the field as invalid.
    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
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

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    pub fn density(mut self, density: Density) -> Self {
        self.density = Some(density);
        self
    }

    pub fn required(mut self, required: bool) -> Self {
        self.required = required;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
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
        let theme = Theme::current(window, cx).with_density(self.density);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let id = self.state.entity_id();
        let (input, max_length) = {
            let state = self.state.read(cx);
            (state.input.clone(), state.max_length)
        };
        let disabled = self.disabled;
        let placeholder = self.placeholder.unwrap_or_default();
        let name = self.accessibility_label.or(self.label.clone());
        input.update(cx, |input, cx| {
            input.set_disabled(disabled, cx);
            if *input.presentation().placeholder() != placeholder {
                input.set_placeholder(placeholder.clone(), window, cx);
            }
            input.set_editor_style(InputEditorStyle {
                foreground: color(palette.text),
                muted_foreground: color(palette.text_subtle),
                selection: color(palette.accent_soft_hover),
                caret: color(palette.text),
                ..Default::default()
            });
            input.set_accessibility(
                InputAccessibility::new(Some(Role::TextInput))
                    .with_label(name)
                    .with_placeholder((!placeholder.is_empty()).then_some(placeholder)),
            );
        });
        // Like a text field on the web, it also shows the ring after a click.
        let ring = input.focus_handle(cx).is_focused(window);
        let count = max_length.filter(|_| self.show_count).map(|max_length| {
            let length = input.read(cx).value().chars().count();
            SharedString::from(format!("{length}/{max_length}"))
        });

        let padding_block = match self.size {
            Size::Sm => metrics.control_padding_block_sm,
            Size::Md => metrics.control_padding_block_md,
            Size::Lg => metrics.control_padding_block_lg,
        };
        let focus_input = {
            let input = input.clone();
            move |window: &mut Window, cx: &mut App| {
                if !disabled {
                    input.update(cx, |input, cx| input.focus(window, cx));
                }
            }
        };
        let focus_from_label = focus_input.clone();
        let control = InputBase::new(("text-field", id))
            .semantic_owner(input.entity_id())
            .disabled(disabled)
            .on_mouse_down(MouseButton::Left, move |_, window, cx| {
                // The text and the controls in the field handle their own clicks.
                if !window.default_prevented() {
                    window.prevent_default();
                    focus_input(window, cx);
                }
            })
            .flex()
            .items_center()
            .w_full()
            .min_h(theme.control_height(self.size))
            .gap(length(metrics.space_2))
            .px(length(metrics.space_3))
            .py(length(padding_block))
            .border_1()
            .border_color(color(if self.error.is_some() {
                palette.danger
            } else {
                palette.border_strong
            }))
            .rounded(length(metrics.radius_md))
            .bg(color(if disabled {
                palette.surface_muted
            } else {
                palette.surface_raised
            }))
            .text_color(color(palette.text))
            .text_size(theme.control_font_size(self.size))
            .cursor(if disabled {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::IBeam
            })
            .when(disabled, |this| this.opacity(0.7))
            .children(self.leading)
            .child(div().flex_1().min_w_0().child(input))
            .children(self.trailing);

        let message = FieldMessage::new(self.error, self.hint, &theme);
        scoped(
            theme.density,
            div()
                .id(("field", id))
                .flex()
                .flex_col()
                .w_full()
                .gap(length(metrics.space_1_5))
                .text_size(length(metrics.font_md.large))
                .line_height(gpui::relative(metrics.line_height_normal))
                .when_some(self.label, |this, label| {
                    this.child(field_label(label, self.required, &theme).on_mouse_down(
                        MouseButton::Left,
                        move |_, window, cx| {
                            window.prevent_default();
                            focus_from_label(window, cx);
                        },
                    ))
                })
                .child(focus_ring(control, ring, length(metrics.radius_md), &theme))
                .when(message.is_some() || count.is_some(), |this| {
                    this.child(
                        div()
                            .flex()
                            .justify_between()
                            .gap(px(0.))
                            .child(div().min_w_0().children(message))
                            .when_some(count, |this, count| {
                                this.child(
                                    div()
                                        .flex_none()
                                        .ml(length(metrics.space_2))
                                        .text_size(length(metrics.font_sm.large))
                                        .text_color(color(palette.text_muted))
                                        .child(count),
                                )
                            }),
                    )
                }),
        )
    }
}
