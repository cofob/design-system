use gpui::{
    AnyElement, App, Div, ElementId, FocusHandle, InteractiveElement, IntoElement, KeyDownEvent,
    ListOffset, ListState, ParentElement, Pixels, RenderOnce, ScrollHandle,
    StatefulInteractiveElement as _, Styled as _, Window, div, point, px,
};
use gpui_kit::base::{ScrollBounce, Scrollbar, ScrollbarHandle};

use crate::{
    focus_ring::focus_visible,
    theme::{Theme, color, length},
};

/// An area that scrolls vertically, has a scrollbar, and follows the focus. It fills its parent.
#[derive(IntoElement)]
pub struct ScrollArea {
    id: ElementId,
    scroll: Option<ScrollHandle>,
    keyboard: bool,
    children: Vec<AnyElement>,
}

impl ScrollArea {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            scroll: None,
            keyboard: false,
            children: Vec::new(),
        }
    }

    /// Reads and sets the position from outside.
    pub fn track_scroll(mut self, scroll: &ScrollHandle) -> Self {
        self.scroll = Some(scroll.clone());
        self
    }

    /// Lets the person move the focus to the area and scroll it with the keyboard.
    pub(crate) fn keyboard(mut self) -> Self {
        self.keyboard = true;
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
        let area = div().relative().size_full();
        let area = if self.keyboard {
            keyboard_scroll(area, &self.id, Scroller::Area(scroll.clone()), window, cx)
        } else {
            area
        };
        let ring = self
            .keyboard
            .then(|| inner_ring(&self.id, 0., &theme, window, cx));
        area.child(ScrollBounce::new(
            (self.id.clone(), "bounce"),
            &scroll,
            content,
        ))
        .child(scrollbar(self.id, &scroll, &theme))
        .children(ring.flatten())
    }
}

/// The scrollbar over an area that scrolls.
pub(crate) fn scrollbar<H: ScrollbarHandle + Clone>(
    id: ElementId,
    scroll: &H,
    theme: &Theme,
) -> impl IntoElement + use<H> {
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

/// The position of an area that scrolls.
#[derive(Clone)]
pub(crate) enum Scroller {
    Area(ScrollHandle),
    Lazy(ListState),
}

/// How near to the end still counts as the end.
const END: Pixels = px(16.);

impl Scroller {
    fn max(&self) -> Pixels {
        match self {
            Self::Area(scroll) => scroll.max_offset().y,
            Self::Lazy(list) => list.max_offset_for_scrollbar().y,
        }
    }

    fn height(&self) -> Pixels {
        match self {
            Self::Area(scroll) => scroll.bounds().size.height,
            Self::Lazy(list) => list.viewport_bounds().size.height,
        }
    }

    fn scroll_by(&self, distance: Pixels) {
        match self {
            Self::Area(scroll) => {
                let mut offset = scroll.offset();
                offset.y = (offset.y - distance).clamp(-self.max(), px(0.));
                scroll.set_offset(offset);
            }
            Self::Lazy(list) => list.scroll_by(distance),
        }
    }

    fn to_start(&self) {
        match self {
            Self::Area(scroll) => scroll.set_offset(point(scroll.offset().x, px(0.))),
            Self::Lazy(list) => list.scroll_to(ListOffset::default()),
        }
    }

    pub(crate) fn to_end(&self) {
        match self {
            Self::Area(scroll) => scroll.scroll_to_bottom(),
            Self::Lazy(list) => list.scroll_to_end(),
        }
    }

    pub(crate) fn is_at_end(&self) -> bool {
        match self {
            Self::Area(scroll) => scroll.max_offset().y + scroll.offset().y <= END,
            // The list does not know the heights of the rows that did not render.
            Self::Lazy(list) => {
                let count = list.item_count();
                list.logical_scroll_top().item_ix >= count
                    || list
                        .bounds_for_item(count - 1)
                        .is_some_and(|last| last.bottom() <= list.viewport_bounds().bottom() + END)
            }
        }
    }

    /// Scrolls after a key. Returns whether the key is for the area.
    fn key(&self, event: &KeyDownEvent) -> bool {
        let page = self.height() * 0.875;
        let key = &event.keystroke;
        if key.modifiers.alt || key.modifiers.control || key.modifiers.platform {
            return false;
        }
        match key.key.as_str() {
            "down" => self.scroll_by(px(40.)),
            "up" => self.scroll_by(px(-40.)),
            "space" if key.modifiers.shift => self.scroll_by(-page),
            "pagedown" | "space" => self.scroll_by(page),
            "pageup" => self.scroll_by(-page),
            "home" => self.to_start(),
            "end" => self.to_end(),
            _ => return false,
        }
        true
    }
}

pub(crate) fn scroll_focus(id: &ElementId, window: &mut Window, cx: &mut App) -> FocusHandle {
    window
        .use_keyed_state((id.clone(), "scroll-focus"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone()
}

/// Makes the area a stop for Tab while it scrolls. The arrow keys, Page Up, Page Down, Home, and End then scroll it.
pub(crate) fn keyboard_scroll<E: InteractiveElement>(
    area: E,
    id: &ElementId,
    scroller: Scroller,
    window: &mut Window,
    cx: &mut App,
) -> E {
    let focus = scroll_focus(id, window, cx);
    let scrolls = scroller.max() > px(0.);
    area.track_focus(&focus.clone().tab_stop(scrolls))
        .on_key_down(move |event, window, cx| {
            if focus.is_focused(window) && scroller.key(event) {
                cx.stop_propagation();
                window.refresh();
            }
        })
}

/// The focus ring at the inside of an area that scrolls.
pub(crate) fn inner_ring(
    id: &ElementId,
    radius: f32,
    theme: &Theme,
    window: &mut Window,
    cx: &mut App,
) -> Option<Div> {
    let focus = scroll_focus(id, window, cx);
    focus_visible(&focus, window).then(|| {
        div()
            .absolute()
            .inset_0()
            .border(px(theme.metrics.focus_width))
            .border_color(color(theme.palette.focus))
            .rounded(length(radius))
    })
}
