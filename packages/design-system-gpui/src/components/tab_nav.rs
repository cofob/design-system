use gpui::{
    App, CursorStyle, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, ScrollHandle, SharedString, StatefulInteractiveElement as _, Styled as _,
    Window, accesskit::AriaCurrent, div, prelude::FluentBuilder as _,
};
use gpui_kit::base;

use crate::{
    components::{link_item::LinkItem, tabs::tab_style},
    theme::{Theme, color, length},
};

/// Links that look like tabs. Use [`crate::Tabs`] for content on the same page.
#[derive(IntoElement)]
pub struct TabNav {
    id: ElementId,
    label: SharedString,
    links: Vec<LinkItem>,
}

impl TabNav {
    /// `label` is the name for screen readers.
    pub fn new(
        id: impl Into<ElementId>,
        label: impl Into<SharedString>,
        links: impl IntoIterator<Item = LinkItem>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            links: links.into_iter().collect(),
        }
    }
}

impl RenderOnce for TabNav {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let current = self.links.iter().position(|link| link.current);
        let state = window.use_keyed_state((self.id.clone(), "links"), cx, |_, _| {
            (ScrollHandle::new(), None::<usize>)
        });
        let scroll = state.update(cx, |(scroll, shown), _| {
            if *shown != current {
                *shown = current;
                if let Some(current) = current {
                    scroll.scroll_to_item(current);
                }
            }
            scroll.clone()
        });
        let links = self.links.iter().enumerate().map(|(index, link)| {
            let follow = link.follow();
            let current = link.current;
            let tab = base::Button::new((self.id.clone(), format!("{index}")))
                .role(Role::Link)
                .accessibility_label(link.label.clone())
                .cursor(CursorStyle::PointingHand)
                .when(current, |this| {
                    this.a11y_synthetic_children(|node| {
                        node.parent_node().set_aria_current(AriaCurrent::Page);
                    })
                })
                .on_click(move |event, window, cx| follow(event, window, cx))
                .child(link.label.clone());
            tab_style(tab, current, false, &theme)
        });
        div()
            .id(self.id.clone())
            .role(Role::Navigation)
            .aria_label(self.label.clone())
            .flex()
            .min_w_0()
            .max_w_full()
            .child(
                div()
                    .id("list")
                    .flex()
                    .max_w_full()
                    .gap(length(theme.metrics.space_1))
                    .border_b_1()
                    .border_color(color(theme.palette.border))
                    .overflow_x_scroll()
                    .track_scroll(&scroll)
                    .children(links),
            )
    }
}
