use std::{ops::Range, time::Duration};

use gpui::{
    AnyElement, App, Axis, CursorStyle, Div, ElementId, FontStyle, FontWeight, HighlightStyle,
    InteractiveElement as _, IntoElement, ParentElement as _, Pixels, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base;

use crate::{
    components::{
        bash::{CodeToken, CodeTokenKind},
        code_copy::{CodeCopy, CopyLabels, accessible_name},
        scroll_area::side_scroll,
        selectable::{run_text, selectable},
        tabs::step,
    },
    theme::{Theme, color, length, mix},
    tokens::{FONT_WEIGHT_SEMIBOLD, Palette},
};

/// A file of a [`CodeBlock`].
pub struct CodeFile {
    name: SharedString,
    code: SharedString,
    highlight_lines: Vec<usize>,
}

impl CodeFile {
    pub fn new(name: impl Into<SharedString>, code: impl Into<SharedString>) -> Self {
        Self {
            name: name.into(),
            code: code.into(),
            highlight_lines: Vec::new(),
        }
    }

    /// The numbers of the marked lines, from 1.
    pub fn highlight_lines(mut self, lines: impl IntoIterator<Item = usize>) -> Self {
        self.highlight_lines = lines.into_iter().collect();
        self
    }
}

/// Several lines of code with a copy button.
#[derive(IntoElement)]
pub struct CodeBlock {
    id: ElementId,
    code: SharedString,
    files: Vec<CodeFile>,
    label: Option<SharedString>,
    language: Option<SharedString>,
    show_language: bool,
    title: Option<SharedString>,
    line_numbers: bool,
    highlight_lines: Vec<usize>,
    copyable: bool,
    labels: CopyLabels,
    tokens: Vec<CodeToken>,
}

impl CodeBlock {
    pub fn new(id: impl Into<ElementId>, code: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            code: code.into(),
            files: Vec::new(),
            label: None,
            language: None,
            show_language: true,
            title: None,
            line_numbers: false,
            highlight_lines: Vec::new(),
            copyable: true,
            labels: CopyLabels::new("Copy"),
            tokens: Vec::new(),
        }
    }

    /// Several files, with a tab for each one.
    pub fn files(id: impl Into<ElementId>, files: impl IntoIterator<Item = CodeFile>) -> Self {
        Self {
            files: files.into_iter().collect(),
            ..Self::new(id, "")
        }
    }

    /// The name for screen readers. The default comes from the title or the language.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    pub fn language(mut self, language: impl Into<SharedString>) -> Self {
        self.language = Some(language.into());
        self
    }

    pub fn show_language(mut self, show: bool) -> Self {
        self.show_language = show;
        self
    }

    /// A text in the place of the language, such as the name of the file.
    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    pub fn line_numbers(mut self, line_numbers: bool) -> Self {
        self.line_numbers = line_numbers;
        self
    }

    /// The numbers of the marked lines, from 1.
    pub fn highlight_lines(mut self, lines: impl IntoIterator<Item = usize>) -> Self {
        self.highlight_lines = lines.into_iter().collect();
        self
    }

    /// The parts of the code that have a color, in order. The application finds them.
    pub fn tokens(mut self, tokens: impl IntoIterator<Item = CodeToken>) -> Self {
        self.tokens = tokens.into_iter().collect();
        self
    }

    pub fn copyable(mut self, copyable: bool) -> Self {
        self.copyable = copyable;
        self
    }

    pub fn copy_label(mut self, label: impl Into<SharedString>) -> Self {
        self.labels.copy = label.into();
        self
    }

    pub fn copied_label(mut self, label: impl Into<SharedString>) -> Self {
        self.labels.copied = label.into();
        self
    }

    pub fn copy_reset_after(mut self, time: Duration) -> Self {
        self.labels.reset_after = time;
        self
    }
}

/// The frame of a code block.
pub(crate) fn frame(theme: &Theme) -> Div {
    let (palette, metrics) = (theme.palette, theme.metrics);
    div()
        .flex()
        .flex_col()
        .w_full()
        .min_w_0()
        .border_1()
        .border_color(color(palette.border))
        .rounded(length(metrics.radius_lg))
        .bg(color(palette.surface))
        .text_color(color(palette.text))
}

/// The bar above the code.
pub(crate) fn toolbar(theme: &Theme) -> Div {
    let (palette, metrics) = (theme.palette, theme.metrics);
    div()
        .flex()
        .items_center()
        .justify_between()
        .gap(length(metrics.space_3))
        .min_h(length(metrics.control_height_md))
        .py(length(metrics.space_1_5))
        .pl(length(metrics.space_4))
        .pr(length(metrics.space_2))
        .border_b_1()
        .border_color(color(palette.border))
        .rounded_t(length(metrics.radius_lg - 1.))
        .bg(muted_surface(palette, 0.72))
}

/// The surface with a part of the muted surface.
pub(crate) fn muted_surface(palette: &Palette, amount: f32) -> gpui::Hsla {
    mix(color(palette.surface), color(palette.surface_muted), amount)
}

/// The label in the bar above the code.
pub(crate) fn bar_label(theme: &Theme, cx: &App) -> Div {
    div()
        .min_w_0()
        .font_family(base::Theme::global(cx).tokens.typography.mono.clone())
        .text_size(length(theme.metrics.font_xs.large))
        .line_height(relative(theme.metrics.line_height_snug))
        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
        .text_color(color(theme.palette.text_muted))
}

/// The font of the code. Each line has a whole number of pixels.
pub(crate) fn code_font<E: gpui::Styled>(
    element: E,
    theme: &Theme,
    window: &Window,
    cx: &App,
) -> (E, Pixels) {
    let size = length(theme.metrics.font_sm.large);
    let line =
        (size.to_pixels(window.rem_size()) * (theme.metrics.line_height_normal + 0.1)).round();
    let element = element
        .font_family(base::Theme::global(cx).tokens.typography.mono.clone())
        .text_size(size)
        .line_height(line)
        .whitespace_nowrap();
    (element, line)
}

/// The colors of the parts of the code.
pub(crate) fn token_colors(
    tokens: &[CodeToken],
    palette: &Palette,
) -> Vec<(Range<usize>, HighlightStyle)> {
    let style = |kind| {
        let (token, bold) = match kind {
            CodeTokenKind::Command => (palette.syntax_function, true),
            CodeTokenKind::Comment => (palette.syntax_comment, false),
            CodeTokenKind::Function => (palette.syntax_function, false),
            CodeTokenKind::Keyword => (palette.syntax_keyword, false),
            CodeTokenKind::Operator => (palette.syntax_keyword, true),
            CodeTokenKind::Number | CodeTokenKind::Option => (palette.syntax_constant, false),
            CodeTokenKind::String => (palette.syntax_string, false),
            CodeTokenKind::Variable => (palette.syntax_variable, false),
        };
        HighlightStyle {
            color: Some(color(token)),
            font_weight: bold.then_some(FontWeight(FONT_WEIGHT_SEMIBOLD)),
            font_style: (kind == CodeTokenKind::Comment).then_some(FontStyle::Italic),
            ..Default::default()
        }
    };
    tokens
        .iter()
        .map(|token| (token.range.clone(), style(token.kind)))
        .collect()
}

/// What the code area shows.
pub(crate) struct CodeText<'a> {
    pub(crate) code: &'a SharedString,
    pub(crate) tokens: &'a [CodeToken],
    pub(crate) line_numbers: bool,
    pub(crate) highlight_lines: &'a [usize],
}

impl CodeText<'_> {
    fn render(self, theme: &Theme, window: &Window, cx: &App) -> AnyElement {
        let (palette, metrics) = (theme.palette, theme.metrics);
        // The last line break does not start another line.
        let text = self.code.strip_suffix('\n').unwrap_or(self.code);
        let lines = text.split('\n').count();
        let (content, line) = code_font(div(), theme, window, cx);
        let numbers = self.line_numbers.then(|| {
            let numbers: Vec<String> = (1..=lines).map(|line| line.to_string()).collect();
            div()
                .flex_none()
                .min_w(length(metrics.font_sm.large * 0.6 * 3.))
                .mr(length(metrics.space_4))
                .text_right()
                .text_color(color(palette.text_muted))
                .child(gpui::Text::new_inaccessible(numbers.join("\n").into()))
        });
        let mut tokens = self.tokens.to_vec();
        tokens.retain_mut(|token| {
            token.range.end = token.range.end.min(text.len());
            !token.range.is_empty() && text.get(token.range.clone()).is_some()
        });
        content
            .relative()
            .flex_none()
            .min_w_full()
            .children(
                self.highlight_lines
                    .iter()
                    .filter(|number| (1..=lines).contains(*number))
                    .map(|number| {
                        div()
                            .absolute()
                            .left_0()
                            .right_0()
                            .top(line * (number - 1) as f32)
                            .h(line)
                            .border_l(px(3.))
                            .border_color(color(palette.accent))
                            .bg(color(palette.accent_soft))
                    }),
            )
            .child(
                div()
                    .relative()
                    .flex()
                    .px(length(metrics.space_4))
                    .children(numbers)
                    .child(selectable(
                        "text",
                        div().flex_none().child(
                            run_text(text.to_string()).highlights(token_colors(&tokens, palette)),
                        ),
                    )),
            )
            .into_any_element()
    }
}

/// The code. It scrolls to the side when a line is longer than the block.
pub(crate) fn code_area(
    id: ElementId,
    text: CodeText,
    label: SharedString,
    role: Role,
    window: &mut Window,
    cx: &mut App,
) -> gpui::Stateful<Div> {
    let theme = Theme::current(window, cx);
    let code = text.code.clone();
    let content = text.render(&theme, window, cx);
    let area = div()
        .id(id.clone())
        .role(role)
        .aria_label(label)
        .aria_value(code)
        .w_full()
        .py(length(theme.metrics.space_4));
    let area = side_scroll(&id, area, content, window, cx);
    div().id((id, "code")).w_full().min_w_0().child(area)
}

impl RenderOnce for CodeBlock {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let selected_file = window.use_keyed_state((self.id.clone(), "file"), cx, |_, _| 0_usize);
        let has_files = !self.files.is_empty();
        let selected = (*selected_file.read(cx)).min(self.files.len().saturating_sub(1));
        let name = match (&self.title, &self.language) {
            (Some(title), _) => title.clone(),
            (None, Some(language)) => format!("{language} code").into(),
            (None, None) => "Code".into(),
        };
        let shows_language = self.show_language && self.language.is_some();
        let has_label = self.title.is_some() || shows_language;
        let has_toolbar = has_files || has_label || self.copyable;

        let label = if has_files {
            let count = self.files.len();
            let enabled: Vec<usize> = (0..count).collect();
            let tabs = self.files.iter().enumerate().map(|(index, file)| {
                let current = index == selected;
                let strong = color(palette.text_strong);
                let focus = color(palette.focus);
                let state = selected_file.clone();
                base::Tab::new((self.id.clone(), format!("file-{index}")))
                    .selected(current)
                    .set_position(index + 1, count)
                    .accessibility_label(file.name.clone())
                    .flex_none()
                    .min_h(length(24.))
                    .border_b_2()
                    .border_color(if current {
                        color(palette.accent)
                    } else {
                        gpui::transparent_black()
                    })
                    .text_color(if current {
                        strong
                    } else {
                        color(palette.text_muted)
                    })
                    .whitespace_nowrap()
                    .cursor(CursorStyle::PointingHand)
                    .hover(move |style| style.text_color(strong))
                    .focus_visible(move |style| style.border_color(focus))
                    .on_click(move |_, _, cx| {
                        state.update(cx, |file, cx| {
                            *file = index;
                            cx.notify();
                        });
                    })
                    .child(file.name.clone())
            });
            let state = selected_file.clone();
            bar_label(&theme, cx)
                .flex_1()
                .self_stretch()
                .my(length(-metrics.space_1_5))
                .capture_key_down(move |event, _, cx| {
                    let key = &event.keystroke;
                    if !key.modifiers.modified()
                        && let Some(index) = step(&key.key, false, selected, &enabled)
                    {
                        state.update(cx, |file, cx| {
                            *file = index;
                            cx.notify();
                        });
                    }
                })
                .child(
                    base::Tabs::new((self.id.clone(), "files"))
                        .axis(Axis::Horizontal)
                        .role(Role::TabList)
                        .aria_label(self.label.clone().unwrap_or_else(|| "Files".into()))
                        .flex()
                        .size_full()
                        .gap(length(metrics.space_4))
                        .overflow_x_scroll()
                        .children(tabs),
                )
        } else {
            let label = bar_label(&theme, cx);
            match (self.title.clone(), &self.language) {
                (Some(title), _) => label.text_color(color(palette.text_strong)).child(title),
                (None, Some(language)) if shows_language => label.child(language.to_uppercase()),
                _ => label,
            }
        };

        let (code, highlight_lines) = match self.files.get(selected) {
            Some(file) => (&file.code, &file.highlight_lines),
            None => (&self.code, &self.highlight_lines),
        };
        let copy = self.copyable.then(|| {
            let what = match (&self.title, &self.language) {
                (Some(title), _) if !has_files => title.to_string(),
                (_, Some(language)) => format!("{language} code"),
                _ => "code".into(),
            };
            CodeCopy {
                id: (self.id.clone(), "copy").into(),
                value: code.clone(),
                name: accessible_name(&self.labels.copy, format!("Copy {what}"), None),
                copied_name: accessible_name(
                    &self.labels.copied,
                    "Code copied to clipboard".into(),
                    None,
                ),
                labels: self.labels,
            }
        });
        let (role, name) = match (self.files.get(selected), self.label) {
            (Some(file), _) => (Role::TabPanel, file.name.clone()),
            (None, Some(label)) => (Role::Region, label),
            (None, None) => (Role::Group, name),
        };
        let area_id = ElementId::from((self.id.clone(), format!("code-{selected}")));
        let area = code_area(
            area_id,
            CodeText {
                code,
                tokens: &self.tokens,
                line_numbers: self.line_numbers,
                highlight_lines,
            },
            name,
            role,
            window,
            cx,
        );
        let radius = length(metrics.radius_lg - 1.);
        frame(&theme)
            .id(self.id)
            .when(has_toolbar, |this| {
                this.child(toolbar(&theme).child(label).children(copy))
            })
            .child(
                area.bg(muted_surface(palette, 0.54))
                    .rounded_b(radius)
                    .when(!has_toolbar, |this| this.rounded_t(radius)),
            )
    }
}
