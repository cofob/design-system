use std::{ops::Range, time::Duration};

use gpui::{
    AnyElement, App, Div, ElementId, FontWeight, HighlightStyle, InteractiveElement as _,
    IntoElement, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, prelude::FluentBuilder as _,
};

use crate::{
    Link, LinkUnderline,
    components::{
        bash::tokenize_bash_command,
        code_block::{bar_label, code_font, frame, muted_surface, token_colors, toolbar},
        code_copy::{CodeCopy, CopyLabels, accessible_name},
        scroll_area::side_scroll,
        selectable::{run_text, selectable},
        terminal::{TerminalToken, tokenize},
    },
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_BOLD,
};

/// A command of a [`TerminalCodeBlock`] and its output.
pub struct TerminalEntry {
    command: SharedString,
    output: Option<SharedString>,
}

impl TerminalEntry {
    pub fn new(command: impl Into<SharedString>) -> Self {
        Self {
            command: command.into(),
            output: None,
        }
    }

    /// The colors and the links of the terminal stay. Other control sequences are removed.
    pub fn output(mut self, output: impl Into<SharedString>) -> Self {
        self.output = Some(output.into());
        self
    }
}

/// Commands and their output.
#[derive(IntoElement)]
pub struct TerminalCodeBlock {
    id: ElementId,
    entries: Vec<TerminalEntry>,
    label: Option<SharedString>,
    prompt: SharedString,
    copyable: bool,
    labels: CopyLabels,
    output_label: SharedString,
}

impl TerminalCodeBlock {
    pub fn new(id: impl Into<ElementId>, entries: impl IntoIterator<Item = TerminalEntry>) -> Self {
        Self {
            id: id.into(),
            entries: entries.into_iter().collect(),
            label: None,
            prompt: "$".into(),
            copyable: true,
            labels: CopyLabels::new("Copy command"),
            output_label: "Command output".into(),
        }
    }

    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    pub fn prompt(mut self, prompt: impl Into<SharedString>) -> Self {
        self.prompt = prompt.into();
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

    /// The name of the output for screen readers. The number of the command follows it.
    pub fn output_label(mut self, label: impl Into<SharedString>) -> Self {
        self.output_label = label.into();
        self
    }
}

/// Splits the output into lines.
fn output_lines(output: &str) -> Vec<Vec<TerminalToken>> {
    let mut lines: Vec<Vec<TerminalToken>> = vec![Vec::new()];
    for token in tokenize(output) {
        for (index, text) in token.text.split('\n').enumerate() {
            if index > 0 {
                lines.push(Vec::new());
            }
            if !text.is_empty() {
                let line = lines.last_mut().expect("a line");
                line.push(TerminalToken {
                    text: text.into(),
                    ..token.clone()
                });
            }
        }
    }
    if lines.len() > 1 && lines.last().is_some_and(Vec::is_empty) {
        lines.pop();
    }
    lines
}

/// A text with several styles.
fn styled(
    tokens: &[TerminalToken],
    theme: &Theme,
) -> (String, Vec<(Range<usize>, HighlightStyle)>) {
    let mut text = String::new();
    let mut highlights = Vec::new();
    for token in tokens {
        let start = text.len();
        if token.style.concealed {
            text.extend(token.text.chars().map(|_| ' '));
        } else {
            text += &token.text;
        }
        highlights.push((start..text.len(), token.style.highlight(theme.palette)));
    }
    (text, highlights)
}

/// Lines without links are one text. A line with a link is a row of texts and links.
fn output(output: &str, theme: &Theme) -> Vec<AnyElement> {
    let mut parts: Vec<AnyElement> = Vec::new();
    let mut plain: Vec<TerminalToken> = Vec::new();
    let mut plain_lines = 0;
    let flush = |plain: &mut Vec<TerminalToken>, lines: &mut usize, parts: &mut Vec<_>| {
        if *lines == 0 {
            return;
        }
        *lines = 0;
        let (text, highlights) = styled(plain, theme);
        plain.clear();
        parts.push(
            selectable(
                ("text", parts.len()),
                div().child(run_text(text).highlights(highlights)),
            )
            .into_any_element(),
        );
    };
    for line in output_lines(output) {
        if line.iter().any(|token| token.href.is_some()) {
            flush(&mut plain, &mut plain_lines, &mut parts);
            let index = parts.len();
            let pieces = line.into_iter().enumerate().map(|(position, token)| {
                let (text, highlights) = styled(std::slice::from_ref(&token), theme);
                let style = highlights.into_iter().next().map(|(_, style)| style);
                let style = style.unwrap_or_default();
                match token.href {
                    Some(href) if !token.style.concealed => div()
                        .when_some(style.color, |this, color| this.text_color(color))
                        .when_some(style.font_weight, |this, weight| this.font_weight(weight))
                        .child(
                            Link::new(
                                (ElementId::from(("link", index)), position.to_string()),
                                text,
                            )
                            .href(href)
                            .external(true)
                            .quiet(true)
                            .underline(LinkUnderline::Always),
                        )
                        .into_any_element(),
                    _ => {
                        let end = text.len();
                        run_text(text)
                            .highlights(vec![(0..end, style)])
                            .into_any_element()
                    }
                }
            });
            parts.push(
                selectable(("text", index), div().flex().children(pieces)).into_any_element(),
            );
            continue;
        }
        if plain_lines > 0 {
            match plain.last_mut() {
                Some(last) => last.text.push('\n'),
                None => plain.push(TerminalToken {
                    text: "\n".into(),
                    style: Default::default(),
                    href: None,
                }),
            }
        }
        plain_lines += 1;
        plain.extend(line);
    }
    flush(&mut plain, &mut plain_lines, &mut parts);
    parts
}

impl RenderOnce for TerminalCodeBlock {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let role = if self.label.is_some() {
            Role::Region
        } else {
            Role::Group
        };
        let label = self.label.unwrap_or_else(|| "Terminal".into());
        let count = self.entries.len();
        let radius = length(metrics.radius_lg - 1.);
        let mut rows: Vec<AnyElement> = Vec::new();
        for (index, entry) in self.entries.into_iter().enumerate() {
            let number = index + 1;
            let id = ElementId::from((self.id.clone(), format!("command-{number}")));
            let last = number == count;
            let (text, line): (Div, _) = code_font(div(), &theme, window, cx);
            let copy = self.copyable.then(|| CodeCopy {
                id: (id.clone(), "copy").into(),
                value: entry.command.clone(),
                name: accessible_name(
                    &self.labels.copy,
                    format!("Copy command {number}"),
                    Some(number),
                ),
                copied_name: accessible_name(
                    &self.labels.copied,
                    format!("Command {number} copied to clipboard"),
                    Some(number),
                ),
                labels: self.labels.clone(),
            });
            let lift = (line - length(metrics.control_height_xs).to_pixels(window.rem_size())) / 2.;
            let tokens = tokenize_bash_command(&entry.command);
            rows.push(
                text.flex()
                    .items_start()
                    .gap(length(metrics.space_2))
                    .py(length(metrics.space_3))
                    .pl(length(metrics.space_4))
                    .pr(length(metrics.space_2))
                    .bg(muted_surface(palette, 0.54))
                    .when(last && entry.output.is_none(), |this| {
                        this.rounded_b(radius)
                    })
                    .when(index > 0, |this| {
                        this.border_t_1().border_color(color(palette.border))
                    })
                    .child(
                        div()
                            .flex_none()
                            .text_color(color(palette.accent))
                            .font_weight(FontWeight(FONT_WEIGHT_BOLD))
                            .child(gpui::Text::new_inaccessible(self.prompt.clone())),
                    )
                    .child(
                        div()
                            .id(id.clone())
                            .role(Role::Code)
                            .aria_label(entry.command.clone())
                            .flex_1()
                            .min_w_0()
                            .whitespace_normal()
                            .text_color(color(palette.text_strong))
                            .child(selectable(
                                "text",
                                div().child(
                                    run_text(entry.command)
                                        .highlights(token_colors(&tokens, palette)),
                                ),
                            )),
                    )
                    .children(copy.map(|copy| div().flex_none().my(lift).child(copy)))
                    .into_any_element(),
            );
            if let Some(text) = entry.output {
                let id = ElementId::from((self.id.clone(), format!("output-{number}")));
                let (content, _) = code_font(div(), &theme, window, cx);
                let content = content
                    .flex_none()
                    .min_w_full()
                    .px(length(metrics.space_4))
                    .children(output(&text, &theme));
                let area = div()
                    .id(id.clone())
                    .role(Role::Group)
                    .aria_label(format!("{} {number}", self.output_label))
                    .py(length(metrics.space_3))
                    .border_t_1()
                    .border_dashed()
                    .border_color(color(palette.border))
                    .bg(color(palette.canvas))
                    .text_color(color(palette.text_muted))
                    .when(last, |this| this.rounded_b(radius));
                rows.push(side_scroll(&id, area, content, window, cx));
            }
        }
        frame(&theme)
            .id(self.id)
            .role(role)
            .aria_label(label.clone())
            .child(toolbar(&theme).child(bar_label(&theme, cx).child(label)))
            .children(rows)
    }
}
