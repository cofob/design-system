use gpui::{
    AnyElement, App, ClickEvent, CursorStyle, ElementId, FontWeight, InteractiveElement as _,
    IntoElement, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base;

use crate::{
    components::link_item::LinkItem,
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// A page before or after the current page.
pub struct PageLink {
    link: LinkItem,
    label: Option<SharedString>,
}

impl PageLink {
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            link: LinkItem::new(title),
            label: None,
        }
    }

    /// The text above the title. The default is "Previous" or "Next".
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The system opens this address, usually in the browser. For a page of the application, use
    /// [`PageLink::on_click`].
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.link = self.link.href(href);
        self
    }

    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.link = self.link.on_click(handler);
        self
    }
}

/// Links to the previous and the next page.
#[derive(IntoElement)]
pub struct PageLinks {
    id: ElementId,
    label: SharedString,
    previous: Option<PageLink>,
    next: Option<PageLink>,
}

impl PageLinks {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: "Previous and next page".into(),
            previous: None,
            next: None,
        }
    }

    /// The name for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn previous(mut self, link: PageLink) -> Self {
        self.previous = Some(link);
        self
    }

    pub fn next(mut self, link: PageLink) -> Self {
        self.next = Some(link);
        self
    }
}

fn link(
    id: ElementId,
    link: PageLink,
    next: bool,
    theme: &Theme,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let label = link
        .label
        .unwrap_or_else(|| if next { "Next" } else { "Previous" }.into());
    let focus = window
        .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone();
    let group = SharedString::from(id.to_string());
    let follow = link.link.follow();
    let button = base::Button::new(id)
        .role(Role::Link)
        .track_focus(&focus)
        .accessibility_label(format!("{label} {}", link.link.label))
        .group(group.clone())
        .flex()
        .flex_col()
        .items_start()
        .when(next, |this| this.items_end().text_right())
        .min_w_0()
        .max_w_full()
        .line_height(gpui::relative(metrics.line_height_normal))
        .cursor(CursorStyle::PointingHand)
        .on_click(move |event, window, cx| follow(event, window, cx))
        .child(
            div()
                .text_size(theme.font_size(metrics.font_sm, window))
                .text_color(color(palette.text_muted))
                .child(label),
        )
        .child(
            div()
                .min_w_0()
                .max_w_full()
                .text_color(color(palette.accent))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .group_hover(group, |style| style.underline())
                .child(link.link.label),
        );
    div()
        .flex()
        .flex_1()
        .min_w(length(192.))
        .when(next, |this| this.justify_end())
        .child(focus_ring(
            button,
            focus_visible(&focus, window),
            length(metrics.radius_xs),
            theme,
        ))
        .into_any_element()
}

impl RenderOnce for PageLinks {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let id = |part: &'static str| ElementId::from((self.id.clone(), part));
        let previous = self
            .previous
            .map(|page| link(id("previous"), page, false, &theme, window, cx));
        let next = self
            .next
            .map(|page| link(id("next"), page, true, &theme, window, cx));
        div()
            .id(self.id.clone())
            .role(Role::Navigation)
            .aria_label(self.label)
            .flex()
            .flex_wrap()
            .w_full()
            .gap(length(theme.metrics.space_4))
            .children(previous)
            .children(next)
    }
}
