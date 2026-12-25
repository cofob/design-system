use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement, RenderOnce,
    ScrollHandle, StatefulInteractiveElement as _, Styled as _, Window, div, px,
};
use gpui_kit::base::{ScrollBounce, Scrollbar};

use crate::theme::{Theme, color};

/// An area that scrolls vertically, has a scrollbar, and follows the focus. It fills its parent.
#[derive(IntoElement)]
pub struct ScrollArea {
    id: ElementId,
    scroll: Option<ScrollHandle>,
    children: Vec<AnyElement>,
}

impl ScrollArea {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            scroll: None,
            children: Vec::new(),
        }
    }

    /// Reads and sets the position from outside.
    pub fn track_scroll(mut self, scroll: &ScrollHandle) -> Self {
        self.scroll = Some(scroll.clone());
        self
    }
}

impl ParentElement for ScrollArea {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for ScrollArea {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let scroll = self.scroll.unwrap_or_else(|| {
            window
                .use_keyed_state((self.id.clone(), "scroll"), cx, |_, _| ScrollHandle::new())
                .read(cx)
                .clone()
        });
        let content = div()
            .id(self.id.clone())
            .size_full()
            .overflow_y_scroll()
            .track_scroll(&scroll)
            .children(self.children);
        let theme = Theme::current(window, cx);
        div()
            .relative()
            .size_full()
            .child(ScrollBounce::new(
                (self.id.clone(), "bounce"),
                &scroll,
                content,
            ))
            .child(scrollbar(self.id, &scroll, &theme))
    }
}

/// The scrollbar over an area that scrolls.
pub(crate) fn scrollbar(
    id: ElementId,
    scroll: &ScrollHandle,
    theme: &Theme,
) -> impl IntoElement + use<> {
    let thumb = color(theme.palette.border_strong);
    div()
        .absolute()
        .inset_0()
        .child(
            Scrollbar::vertical(scroll)
                .id((id, "scrollbar"))
                .styles(move |styles| {
                    styles
                        .thumb(|style| style.bg(thumb).radius(px(3.)))
                        .thumb_hover(|style| style.bg(thumb).radius(px(4.)))
                        .thumb_active(|style| style.bg(thumb).radius(px(4.)))
                }),
        )
}
