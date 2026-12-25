//! Rows in an area that can scroll. It renders only the visible rows if there are many.

use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, Entity, InteractiveElement as _, IntoElement as _, Length,
    ListAlignment, ListOffset, ListSizingBehavior, ListState, ParentElement as _, ScrollHandle,
    StatefulInteractiveElement as _, Styled as _, Window, div, list, px,
};

use crate::{
    components::scroll_area::{Scroller, scrollbar},
    theme::Theme,
};

/// Fewer rows always render, so that the area can be as high as its rows.
const LAZY_ROWS: usize = 200;

pub(crate) type RenderRow = Rc<dyn Fn(usize, &mut Window, &mut App) -> AnyElement>;

/// What an area with rows remembers between frames.
pub(crate) struct RowsArea {
    pub(crate) scroll: ScrollHandle,
    pub(crate) list: ListState,
    lazy: bool,
}

/// Whether only the visible rows render. The area then always has its largest height.
pub(crate) fn is_lazy(count: usize, max_height: Option<Length>) -> bool {
    max_height.is_some() && count > LAZY_ROWS
}

impl RowsArea {
    pub(crate) fn state(id: &ElementId, window: &mut Window, cx: &mut App) -> Entity<Self> {
        window.use_keyed_state((id.clone(), "rows"), cx, |_, _| Self {
            scroll: ScrollHandle::new(),
            list: ListState::new(0, ListAlignment::Top, px(200.)),
            lazy: false,
        })
    }

    pub(crate) fn scroller(&self, lazy: bool) -> Scroller {
        if lazy {
            Scroller::Lazy(self.list.clone())
        } else {
            Scroller::Area(self.scroll.clone())
        }
    }

    /// Shows a row that the keyboard moved to.
    pub(crate) fn reveal(&self, index: usize) {
        if !self.lazy {
            return self.scroll.scroll_to_item(index);
        }
        let (list, view) = (&self.list, self.list.viewport_bounds());
        let top = list.logical_scroll_top().item_ix;
        let row = list.bounds_for_item(index);
        if row.is_some_and(|row| row.top() >= view.top() && row.bottom() <= view.bottom()) {
            return;
        }
        let height = list
            .bounds_for_item(top)
            .map_or(px(0.), |row| row.size.height);
        if index <= top || height <= px(0.) {
            return list.scroll_to(ListOffset {
                item_ix: index,
                offset_in_item: px(0.),
            });
        }
        // The list does not know the heights of the rows that did not render. They are equal to the first row.
        let first = ((index + 1) as f32 - view.size.height / height).max(0.);
        list.scroll_to(ListOffset {
            item_ix: first as usize,
            offset_in_item: height * first.fract(),
        });
    }
}

/// The rows. The parent is a column that limits the height.
pub(crate) fn rows_area(
    id: &ElementId,
    count: usize,
    max_height: Option<Length>,
    render: RenderRow,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let state = RowsArea::state(id, window, cx);
    let lazy = is_lazy(count, max_height);
    let rows = state.update(cx, |state, _| {
        let known = state.list.item_count();
        // The first rows keep their places.
        if known > count {
            state.list.splice(count..known, 0);
        } else if known < count {
            state.list.splice(known..known, count - known);
        }
        if lazy && !state.lazy {
            // The rows were in the other kind of area until now.
            let top = state.scroll.top_item();
            state.list.scroll_to(ListOffset {
                item_ix: top,
                offset_in_item: state.scroll.bounds_for_item(top).map_or(px(0.), |row| {
                    (state.scroll.bounds().top() - row.top()).max(px(0.))
                }),
            });
        }
        state.lazy = lazy;
        state.list.clone()
    });
    if lazy {
        return div()
            .relative()
            .flex_1()
            .min_h_0()
            .w_full()
            .child(
                list(rows.clone(), move |index, window, cx| {
                    div()
                        .w_full()
                        .child(render(index, window, cx))
                        .into_any_element()
                })
                .with_sizing_behavior(ListSizingBehavior::Auto)
                .size_full(),
            )
            .child(scrollbar(id.clone(), &rows, &theme))
            .into_any_element();
    }
    let rows = (0..count).map(|index| render(index, window, cx)).collect();
    all_rows(id, rows, max_height, window, cx)
}

/// Rows that all render.
pub(crate) fn all_rows(
    id: &ElementId,
    rows: Vec<AnyElement>,
    max_height: Option<Length>,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let scroll = RowsArea::state(id, window, cx).read(cx).scroll.clone();
    let column = div().flex().flex_col().w_full().children(rows);
    if max_height.is_none() {
        return column.into_any_element();
    }
    div()
        .relative()
        .flex()
        .flex_col()
        .min_h_0()
        .w_full()
        .child(
            column
                .id((id.clone(), "area"))
                .min_h_0()
                .overflow_y_scroll()
                .track_scroll(&scroll),
        )
        .child(scrollbar(id.clone(), &scroll, &theme))
        .into_any_element()
}
