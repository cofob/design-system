use std::rc::Rc;

use gpui::{
    AnyElement, App, CursorStyle, Div, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base;

use crate::{
    ButtonVariant, Icon, IconButton, IconButtonSize,
    components::open_state::Handler,
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// Short view of another message.
#[derive(IntoElement)]
pub struct MessageQuote {
    id: ElementId,
    author: SharedString,
    text: SharedString,
    leading: Option<AnyElement>,
    href: Option<SharedString>,
    on_select: Option<Handler>,
    on_remove: Option<Handler>,
    remove_label: SharedString,
}

impl MessageQuote {
    /// The person who wrote the message, or a title such as "Pinned message", and the start of the message. The text
    /// stays in one line.
    pub fn new(
        id: impl Into<ElementId>,
        author: impl Into<SharedString>,
        text: impl Into<SharedString>,
    ) -> Self {
        Self {
            id: id.into(),
            author: author.into(),
            text: text.into(),
            leading: None,
            href: None,
            on_select: None,
            on_remove: None,
            remove_label: "Remove quote".into(),
        }
    }

    /// Small picture or icon before the text.
    pub fn leading(mut self, leading: impl IntoElement) -> Self {
        self.leading = Some(leading.into_any_element());
        self
    }

    /// Makes the quote a link.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    /// Makes the quote a button, for example to show the message.
    pub fn on_select(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_select = Some(Rc::new(handler));
        self
    }

    /// Adds a remove button.
    pub fn on_remove(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_remove = Some(Rc::new(handler));
        self
    }

    pub fn remove_label(mut self, label: impl Into<SharedString>) -> Self {
        self.remove_label = label.into();
        self
    }
}

impl RenderOnce for MessageQuote {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let radius = length(metrics.radius_md);
        let line = |text: SharedString| div().min_w_0().truncate().child(text);
        let name = SharedString::from(format!("{}: {}", self.author, self.text));
        let content = div()
            .flex()
            .w_full()
            .min_w_0()
            .items_center()
            .gap(length(metrics.space_2))
            .px(length(metrics.space_3))
            .py(length(metrics.space_1_5))
            .text_color(color(palette.text))
            .text_size(theme.font_size(metrics.font_sm, window))
            .line_height(relative(metrics.line_height_snug))
            .children(self.leading.map(|leading| {
                div()
                    .flex()
                    .flex_none()
                    .items_center()
                    .justify_center()
                    .size(length(metrics.icon_8))
                    .rounded(length(metrics.radius_sm))
                    .overflow_hidden()
                    .child(leading)
            }))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .flex_auto()
                    .min_w_0()
                    .child(
                        line(self.author)
                            .text_color(color(palette.accent))
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD)),
                    )
                    .child(line(self.text)),
            );
        let content = if self.href.is_some() || self.on_select.is_some() {
            let focus = window
                .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
                .read(cx)
                .clone();
            let (href, on_select) = (self.href, self.on_select);
            let button = base::Button::new((self.id.clone(), "content"))
                .when(href.is_some(), |this| this.role(Role::Link))
                .accessibility_label(name)
                .track_focus(&focus)
                .w_full()
                .min_w_0()
                .rounded(radius)
                .line_height(window.text_style().line_height)
                .cursor(CursorStyle::PointingHand)
                .on_click(move |_, window, cx| {
                    if let Some(on_select) = &on_select {
                        on_select(window, cx);
                    }
                    if let Some(href) = &href {
                        cx.open_url(href);
                    }
                })
                .child(content);
            focus_ring(button, focus_visible(&focus, window), radius, &theme).into_any_element()
        } else {
            div()
                .id((self.id.clone(), "content"))
                .role(Role::Blockquote)
                .aria_label(name)
                .min_w_0()
                .child(content)
                .into_any_element()
        };
        let line = accent_line(palette.accent);
        div()
            .relative()
            .flex()
            .min_w_0()
            .items_center()
            .rounded(radius)
            // Transparent, because the message around it can have the soft accent color itself.
            .bg(color(palette.accent).opacity(0.14))
            .child(line)
            .child(div().flex_auto().min_w_0().child(content))
            .children(self.on_remove.map(|on_remove| {
                div().flex_none().pr(length(metrics.space_1)).child(
                    IconButton::new((self.id, "remove"), self.remove_label)
                        .variant(ButtonVariant::Ghost)
                        .size(IconButtonSize::Sm)
                        .icon(Icon::new(icons::CROSS))
                        .on_click(move |_, window, cx| on_remove(window, cx)),
                )
            }))
    }
}

/// The line at the start of the quote. Its corners follow the corners of the quote.
fn accent_line(accent: u32) -> Div {
    div()
        .absolute()
        .left_0()
        .top_0()
        .bottom_0()
        .w(px(3.))
        .rounded_l(px(3.))
        .bg(color(accent))
}
