use gpui::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, px, relative, transparent_black,
};

use crate::{
    Icon,
    components::{
        text_flow::{TextPart, line},
        tone::Tone,
    },
    sign_fonts,
    theme::{Theme, color, length},
    tokens::{FONT_WEIGHT_BOLD, FONT_WEIGHT_SEMIBOLD},
};

enum Marker {
    Text(SharedString),
    Icon(Box<Icon>),
}

/// An event in a [`Timeline`].
pub struct TimelineItem {
    title: TextPart,
    time: Option<TextPart>,
    body: Option<TextPart>,
    tone: Tone,
    tone_label: Option<SharedString>,
    marker: Option<Marker>,
}

impl TimelineItem {
    /// The title is a text or a [`crate::Link`].
    pub fn new(title: impl Into<TextPart>) -> Self {
        Self {
            title: title.into(),
            time: None,
            body: None,
            tone: Tone::default(),
            tone_label: None,
            marker: None,
        }
    }

    /// A text or a [`crate::RelativeTime`].
    pub fn time(mut self, time: impl Into<TextPart>) -> Self {
        self.time = Some(time.into());
        self
    }

    pub fn body(mut self, body: impl Into<TextPart>) -> Self {
        self.body = Some(body.into());
        self
    }

    /// Also shows the sign of the tone as the marker.
    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    /// The text that screen readers read before the title. The default is the name of the tone.
    pub fn tone_label(mut self, label: impl Into<SharedString>) -> Self {
        self.tone_label = Some(label.into());
        self
    }

    /// A short text in place of the dot.
    pub fn marker(mut self, marker: impl Into<SharedString>) -> Self {
        self.marker = Some(Marker::Text(marker.into()));
        self
    }

    /// An icon in place of the dot.
    pub fn icon(mut self, icon: Icon) -> Self {
        self.marker = Some(Marker::Icon(Box::new(icon)));
        self
    }
}

/// Events in the order of time.
#[derive(IntoElement)]
pub struct Timeline {
    id: ElementId,
    label: SharedString,
    items: Vec<TimelineItem>,
}

impl Timeline {
    /// The label is the name of the list for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            items: Vec::new(),
        }
    }

    pub fn item(mut self, item: TimelineItem) -> Self {
        self.items.push(item);
        self
    }
}

fn marker(item: &mut TimelineItem, theme: &Theme, window: &Window) -> AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let content = item.marker.take().or(match item.tone {
        Tone::Neutral | Tone::Accent => None,
        Tone::Info => Some(Marker::Text("i".into())),
        Tone::Success => Some(Marker::Text("✓".into())),
        Tone::Warning => Some(Marker::Text("!".into())),
        Tone::Danger => Some(Marker::Text("×".into())),
    });
    let colors = item.tone.colors(palette);
    let filled = content.is_some();
    let (border, background, text) = match item.tone {
        Tone::Neutral if filled => (
            color(palette.border_strong),
            color(palette.surface_raised),
            color(palette.text_muted),
        ),
        Tone::Neutral => (
            transparent_black(),
            transparent_black(),
            color(palette.text_subtle),
        ),
        Tone::Accent if filled => (
            transparent_black(),
            color(palette.surface_raised),
            colors.text,
        ),
        Tone::Accent => (transparent_black(), transparent_black(), colors.text),
        _ => (colors.border, colors.surface, colors.text),
    };
    div()
        .flex()
        .flex_none()
        .items_center()
        .justify_center()
        .size(length(metrics.icon_6))
        .border_1()
        .border_color(border)
        .rounded_full()
        .bg(background)
        .text_color(text)
        .text_size(theme.font_size(metrics.font_sm, window))
        .font_weight(FontWeight(FONT_WEIGHT_BOLD))
        .line_height(relative(1.))
        .map(sign_fonts)
        .map(|this| match content {
            None => this.child(
                div()
                    .size(length(metrics.icon_5 / 2.))
                    .rounded_full()
                    .bg(text),
            ),
            Some(Marker::Text(text)) => this.child(text),
            Some(Marker::Icon(icon)) => this.child(icon.size(metrics.icon_3_5)),
        })
        .into_any_element()
}

impl RenderOnce for Timeline {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let last = self.items.len().saturating_sub(1);
        let items = self.items.into_iter().enumerate().map(|(index, mut item)| {
            let marker = marker(&mut item, &theme, window);
            let tone_label = item
                .tone_label
                .or(item.tone.label().map(SharedString::from));
            let title_style = div()
                .text_color(color(palette.text_strong))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD));
            let (marker, title) = if item.title.element.is_some() {
                // The title has its own role, so the marker has the tone.
                let marker = div().id("tone").flex_none().child(marker);
                let marker = marker.when_some(tone_label, |this, label| {
                    this.role(Role::Label).aria_value(label)
                });
                let title = line("title", title_style, item.title);
                (marker.into_any_element(), title.into_any_element())
            } else {
                let text = item.title.label;
                let name = match &tone_label {
                    Some(label) => format!("{label}: {text}").into(),
                    None => text.clone(),
                };
                let title = title_style.id("title").role(Role::Label);
                let title = title.aria_value(name).child(text);
                (marker, title.into_any_element())
            };
            div()
                .id(("item", index))
                .role(Role::ListItem)
                .relative()
                .flex()
                .gap(length(metrics.space_3))
                .when(index < last, |this| {
                    this.pb(length(metrics.space_6)).child(
                        div()
                            .absolute()
                            .top(length(metrics.icon_6 + metrics.space_1))
                            .bottom(length(metrics.space_1))
                            .left(length(metrics.icon_6 / 2.))
                            .ml(px(-0.5))
                            .w(px(1.))
                            .bg(color(palette.border_strong)),
                    )
                })
                .child(marker)
                .child(
                    div()
                        .flex_1()
                        .min_w_0()
                        .when_some(item.time, |this, time| {
                            this.child(line(
                                "time",
                                div()
                                    .text_color(color(palette.text_muted))
                                    .text_size(theme.font_size(metrics.font_sm, window))
                                    .line_height(length(metrics.icon_6)),
                                time,
                            ))
                        })
                        .child(title)
                        .when_some(item.body, |this, body| {
                            this.child(line(
                                "body",
                                div()
                                    .mt(length(metrics.space_1))
                                    .text_color(color(palette.text_muted)),
                                body,
                            ))
                        }),
                )
        });
        div()
            .id(self.id)
            .role(Role::List)
            .aria_label(self.label)
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .children(items)
    }
}
