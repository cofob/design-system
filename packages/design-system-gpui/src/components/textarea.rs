use gpui::{
    App, CursorStyle, Entity, Focusable as _, InteractiveElement as _, IntoElement, MouseButton,
    ParentElement as _, RenderOnce, Role, SharedString, Styled as _, Window, div, px,
};
use gpui_kit::base::input::{InputAccessibility, InputBase};

use crate::{
    components::{
        field::{Count, FieldProps, control_box, field_props},
        text_field::editor_style,
        text_state::TextareaState,
    },
    focus_ring::focus_ring,
    theme::{ROOT_FONT_SIZE, Size, Theme, length},
};

/// Text input with several lines.
#[derive(IntoElement)]
pub struct Textarea {
    state: Entity<TextareaState>,
    props: FieldProps,
    placeholder: Option<SharedString>,
    rows: usize,
    max_rows: Option<usize>,
    autosize: bool,
    read_only: bool,
    show_count: bool,
    count_label: Option<SharedString>,
}

field_props!(Textarea);

impl Textarea {
    pub fn new(state: &Entity<TextareaState>) -> Self {
        Self {
            state: state.clone(),
            props: FieldProps::default(),
            placeholder: None,
            rows: 4,
            max_rows: None,
            autosize: false,
            read_only: false,
            show_count: false,
            count_label: None,
        }
    }

    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = Some(placeholder.into());
        self
    }

    /// The lines that are visible.
    pub fn rows(mut self, rows: usize) -> Self {
        self.rows = rows;
        self
    }

    /// The most lines that are visible with [`Textarea::autosize`].
    pub fn max_rows(mut self, max_rows: usize) -> Self {
        self.max_rows = Some(max_rows);
        self
    }

    /// Grows with the text.
    pub fn autosize(mut self, autosize: bool) -> Self {
        self.autosize = autosize;
        self
    }

    /// The text can be selected and copied, but not changed.
    pub fn read_only(mut self, read_only: bool) -> Self {
        self.read_only = read_only;
        self
    }

    /// Shows the number of characters. Set [`TextareaState::max_length`] too.
    pub fn show_count(mut self, show_count: bool) -> Self {
        self.show_count = show_count;
        self
    }

    /// The name of the number for screen readers.
    pub fn count_label(mut self, label: impl Into<SharedString>) -> Self {
        self.count_label = Some(label.into());
        self
    }
}

impl RenderOnce for Textarea {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let id = self.state.entity_id();
        let (input, max_length) = {
            let state = self.state.read(cx);
            (state.input.clone(), state.max_length)
        };
        let (read_only, disabled) = (self.read_only, self.props.is_disabled());
        let placeholder = self.placeholder.unwrap_or_default();
        let name = self.props.text_input_name();
        let grow = self
            .autosize
            .then_some((self.rows, self.max_rows.unwrap_or(usize::MAX)));
        let applied = window.use_keyed_state(("textarea-rows", id), cx, |_, _| None);
        let changed = *applied.read(cx) != Some(grow);
        applied.update(cx, |applied, _| *applied = Some(grow));
        input.update(cx, |input, cx| {
            input.set_disabled(disabled, cx);
            input.set_readonly(read_only, cx);
            if let Some((rows, max_rows)) = grow.filter(|_| changed) {
                input.set_auto_grow(rows, max_rows, cx);
            }
            if *input.presentation().placeholder() != placeholder {
                input.set_placeholder(placeholder.clone(), window, cx);
            }
            input.set_editor_style(editor_style(&theme));
            input.set_accessibility(
                InputAccessibility::new(Some(Role::MultilineTextInput))
                    .with_label(Some(name))
                    .with_placeholder((!placeholder.is_empty()).then_some(placeholder)),
            );
        });
        let focus = input.focus_handle(cx);
        let ring = focus.is_focused(window);
        let count = max_length
            .filter(|_| self.show_count)
            .map(|max_length| Count {
                text: format!("{}/{max_length}", input.read(cx).value().chars().count()).into(),
                label: self.count_label,
            });

        let size = self.props.size;
        let (min_height, padding) = match size {
            Size::Sm => (80., metrics.space_1),
            Size::Md => (112., metrics.space_2),
            Size::Lg => (144., metrics.space_3),
        };
        let line = theme.control_font_size(size).0 * ROOT_FONT_SIZE * metrics.line_height_normal;
        let height =
            (self.rows as f32 * line + 2. * padding).max(min_height * metrics.density_scale);
        let frame = InputBase::new(("textarea", id))
            .semantic_owner(input.entity_id())
            .disabled(disabled);
        let mut control = control_box(frame, size, self.props.is_invalid(), disabled, &theme)
            .on_mouse_down(MouseButton::Left, {
                let focus = focus.clone();
                move |_, window, cx| {
                    if !disabled && !window.default_prevented() {
                        window.prevent_default();
                        focus.focus(window, cx);
                    }
                }
            })
            .items_start()
            .px(length(metrics.space_3))
            .py(length(padding));
        if !disabled {
            control = control.cursor(CursorStyle::IBeam);
        }
        control = if self.autosize {
            control.min_h(px(0.))
        } else {
            control.h(length(height))
        };
        let control = control.child(div().flex_1().min_w_0().h_full().child(input));

        self.props
            .field(Some(&focus))
            .tall(&theme)
            .count(count)
            .child(focus_ring(control, ring, length(metrics.radius_md), &theme))
    }
}
