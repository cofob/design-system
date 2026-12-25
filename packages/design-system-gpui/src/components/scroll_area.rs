use gpui::{
    AnyElement, App, Div, ElementId, FocusHandle, InteractiveElement, IntoElement, KeyDownEvent,
    ListOffset, ListState, ParentElement, Pixels, RenderOnce, Role, ScrollHandle, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, point, prelude::FluentBuilder as _,
    px,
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
    label: Option<SharedString>,
    children: Vec<AnyElement>,
}

impl ScrollArea {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            scroll: None,
            keyboard: false,
            label: None,
            children: Vec::new(),
        }
    }

    /// Reads and sets the position from outside.
    pub fn track_scroll(mut self, scroll: &ScrollHandle) -> Self {
        self.scroll = Some(scroll.clone());
        self
    }

    /// Lets the person move the focus to the area and scroll it with the keyboard. The name is for screen readers.
    pub(crate) fn keyboard(mut self, label: Option<SharedString>) -> Self {
        self.keyboard = true;
        self.label = label;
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
        let area = div()
            .id((self.id.clone(), "keyboard"))
            .relative()
            .size_full();
        let area = if self.keyboard {
            let scroller = Scroller::Area(scroll.clone());
            let label = self.label.filter(|_| scroller.max() > px(0.));
            let area = area.when_some(label, |this, label| {
                this.role(Role::Group).aria_label(label)
            });
            keyboard_scroll(area, &self.id, scroller, window, cx)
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
    /// An area that scrolls to the side.
    Side(ScrollHandle),
}

/// How near to the end still counts as the end.
const END: Pixels = px(16.);

impl Scroller {
    fn max(&self) -> Pixels {
        match self {
            Self::Area(scroll) => scroll.max_offset().y,
            Self::Lazy(list) => list.max_offset_for_scrollbar().y,
            Self::Side(scroll) => scroll.max_offset().x,
        }
    }

    fn height(&self) -> Pixels {
        match self {
            Self::Area(scroll) => scroll.bounds().size.height,
            Self::Lazy(list) => list.viewport_bounds().size.height,
            Self::Side(scroll) => scroll.bounds().size.height,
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
            Self::Side(scroll) => {
                let x = (scroll.offset().x - distance).clamp(-self.max(), px(0.));
                scroll.set_offset(point(x, scroll.offset().y));
            }
        }
    }

    fn to_start(&self) {
        match self {
            Self::Area(scroll) => scroll.set_offset(point(scroll.offset().x, px(0.))),
            Self::Lazy(list) => list.scroll_to(ListOffset::default()),
            Self::Side(scroll) => scroll.set_offset(point(px(0.), scroll.offset().y)),
        }
    }

    pub(crate) fn to_end(&self) {
        match self {
            Self::Area(scroll) => scroll.scroll_to_bottom(),
            Self::Lazy(list) => list.scroll_to_end(),
            Self::Side(scroll) => {
                scroll.set_offset(point(-scroll.max_offset().x, scroll.offset().y));
            }
        }
    }

    pub(crate) fn is_at_end(&self) -> bool {
        match self {
            Self::Area(scroll) => scroll.max_offset().y + scroll.offset().y <= END,
            Self::Side(scroll) => scroll.max_offset().x + scroll.offset().x <= END,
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
        if let Self::Side(_) = self {
            match key.key.as_str() {
                "right" => self.scroll_by(px(40.)),
                "left" => self.scroll_by(px(-40.)),
                "home" => self.to_start(),
                "end" => self.to_end(),
                _ => return false,
            }
            return true;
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

/// The part of a code block that scrolls to the side. It has a name for screen readers.
pub(crate) fn side_scroll(
    id: &ElementId,
    area: gpui::Stateful<Div>,
    content: impl IntoElement,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let scroll = window
        .use_keyed_state((id.clone(), "side-scroll"), cx, |_, _| ScrollHandle::new())
        .read(cx)
        .clone();
    let ring = inner_ring(id, theme.metrics.radius_xs, &theme, window, cx);
    let thumb = color(theme.palette.border_strong);
    let bar = Scrollbar::horizontal(&scroll)
        .id((id.clone(), "side-scrollbar"))
        .styles(move |styles| {
            styles
                .thumb(|style| style.bg(thumb).radius(px(3.)))
                .thumb_hover(|style| style.bg(thumb).radius(px(4.)))
                .thumb_active(|style| style.bg(thumb).radius(px(4.)))
        });
    keyboard_scroll(area, id, Scroller::Side(scroll.clone()), window, cx)
        .relative()
        .min_w_0()
        .child(
            div()
                .id((id.clone(), "side"))
                .flex()
                .w_full()
                .overflow_x_scroll()
                .restrict_scroll_to_axis()
                .track_scroll(&scroll)
                .child(content),
        )
        .child(div().absolute().inset_0().child(bar))
        .children(ring)
        .into_any_element()
}
