use std::rc::Rc;

use gpui::{
    AnyElement, App, AppContext as _, Context, CursorStyle, ElementId, Entity, FocusHandle,
    FontWeight, InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, Pixels,
    RenderOnce, Role, ScrollHandle, SharedString, StatefulInteractiveElement as _, Styled as _,
    Subscription, Window, div, point, prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base::{
    self,
    input::{Enter, MoveDown},
};

use crate::{
    components::{
        copy::announcement,
        layout::with_width,
        scroll_area::ScrollArea,
        search_field::SearchField,
        text_state::{TextEvent, TextFieldState},
        tooltip::{Side, TooltipText, tooltip},
    },
    focus_ring::{focus_ring, focus_visible},
    theme::{Size, Theme, color, length},
    tokens::FONT_WEIGHT_MEDIUM,
};

/// The size of the cells of an [`EmojiPicker`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum EmojiPickerSize {
    #[default]
    Md,
    /// For stickers.
    Lg,
}

/// An emoji or a sticker in an [`EmojiPicker`].
pub struct EmojiPickerItem {
    id: SharedString,
    label: SharedString,
    icon: AnyElement,
    keywords: SharedString,
}

impl EmojiPickerItem {
    /// The icon is a text such as "🙂" or a picture that fills its place.
    pub fn new(
        id: impl Into<SharedString>,
        label: impl Into<SharedString>,
        icon: impl IntoElement,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            icon: icon.into_any_element(),
            keywords: SharedString::default(),
        }
    }

    /// Other words that the search finds.
    pub fn keywords(mut self, keywords: impl Into<SharedString>) -> Self {
        self.keywords = keywords.into();
        self
    }

    /// Every word of the query must be in the texts.
    fn matches(&self, words: &[&str]) -> bool {
        let text = format!("{} {}", self.label, self.keywords).to_lowercase();
        words.iter().all(|word| text.contains(word))
    }
}

/// Emoji or stickers below one title.
pub struct EmojiPickerGroup {
    label: SharedString,
    detail: Option<AnyElement>,
    items: Vec<EmojiPickerItem>,
}

impl EmojiPickerGroup {
    pub fn new(
        label: impl Into<SharedString>,
        items: impl IntoIterator<Item = EmojiPickerItem>,
    ) -> Self {
        Self {
            label: label.into(),
            detail: None,
            items: items.into_iter().collect(),
        }
    }

    /// An element at the end of the title, for example a link to the source.
    pub fn detail(mut self, detail: impl IntoElement) -> Self {
        self.detail = Some(detail.into_any_element());
        self
    }
}

type SelectHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// Emoji or stickers in groups with a search.
#[derive(IntoElement)]
pub struct EmojiPicker {
    id: ElementId,
    groups: Vec<EmojiPickerGroup>,
    size: EmojiPickerSize,
    search_label: SharedString,
    empty_label: SharedString,
    on_select: Option<SelectHandler>,
}

impl EmojiPicker {
    pub fn new(
        id: impl Into<ElementId>,
        groups: impl IntoIterator<Item = EmojiPickerGroup>,
    ) -> Self {
        Self {
            id: id.into(),
            groups: groups.into_iter().collect(),
            size: EmojiPickerSize::default(),
            search_label: "Search".into(),
            empty_label: "Nothing found".into(),
            on_select: None,
        }
    }

    pub fn size(mut self, size: EmojiPickerSize) -> Self {
        self.size = size;
        self
    }

    /// The name of the search field and its placeholder.
    pub fn search_label(mut self, label: impl Into<SharedString>) -> Self {
        self.search_label = label.into();
        self
    }

    /// The text for a search without a result.
    pub fn empty_label(mut self, label: impl Into<SharedString>) -> Self {
        self.empty_label = label.into();
        self
    }

    /// Gets the identifier of the item.
    pub fn on_select(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_select = Some(Rc::new(handler));
        self
    }
}

/// The group and the item.
type Key = (SharedString, SharedString);

struct Picker {
    search: Entity<TextFieldState>,
    /// The item that has the focus or gets it with Tab.
    active: Option<Key>,
    focus: FocusHandle,
    scroll: ScrollHandle,
    _events: Subscription,
}

impl Picker {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let search = cx.new(|cx| TextFieldState::new(window, cx));
        let events = cx.subscribe(&search, |this, _, event, cx| {
            if matches!(event, TextEvent::Change) {
                this.scroll.set_offset(point(px(0.), px(0.)));
            }
            cx.notify();
        });
        Self {
            search,
            active: None,
            focus: cx.focus_handle(),
            scroll: ScrollHandle::new(),
            _events: events,
        }
    }

    /// Moves the focus to the item in the line.
    fn go(
        picker: &Entity<Self>,
        lines: &[Line],
        (line, column): (usize, usize),
        window: &mut Window,
        cx: &mut App,
    ) {
        let line = &lines[line];
        picker.update(cx, |picker, cx| {
            picker.active = Some(line.keys[column].clone());
            picker.focus.focus(window, cx);
            // The title of the group stays visible above its first line.
            let (top, bottom) = (line.title.unwrap_or(line.top), line.top + line.height);
            let (offset, height) = (picker.scroll.offset(), picker.scroll.bounds().size.height);
            let y = if top < -offset.y {
                -top
            } else if bottom > height - offset.y {
                height - bottom
            } else {
                offset.y
            };
            picker.scroll.set_offset(point(offset.x, y));
            cx.notify();
        });
    }
}

/// Items next to each other.
struct Line {
    keys: Vec<Key>,
    /// The start of the title above the line.
    title: Option<Pixels>,
    top: Pixels,
    height: Pixels,
}

/// The place that the key goes to. `None` is the search field.
fn target(lines: &[Line], (line, column): (usize, usize), key: &str) -> Option<(usize, usize)> {
    let last = |line: usize| (line, lines[line].keys.len() - 1);
    let near = |line: usize| (line, column.min(lines[line].keys.len() - 1));
    Some(match key {
        "right" if column + 1 < lines[line].keys.len() => (line, column + 1),
        "right" if line + 1 < lines.len() => (line + 1, 0),
        "left" if column > 0 => (line, column - 1),
        "left" if line > 0 => last(line - 1),
        "down" if line + 1 < lines.len() => near(line + 1),
        "up" if line > 0 => near(line - 1),
        "up" => return None,
        "home" => (0, 0),
        "end" => last(lines.len() - 1),
        _ => (line, column),
    })
}

/// More items than this render only when they are visible.
const LAZY: usize = 200;

impl RenderOnce for EmojiPicker {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let picker = window.use_keyed_state((self.id.clone(), "picker"), cx, Picker::new);
        let state = picker.read(cx);
        let (search, focus, scroll) = (
            state.search.clone(),
            state.focus.clone(),
            state.scroll.clone(),
        );
        let active = state.active.clone();
        let query = search.read(cx).value(cx).to_lowercase();
        let words: Vec<&str> = query.split_whitespace().collect();
        let groups: Vec<EmojiPickerGroup> = self
            .groups
            .into_iter()
            .filter_map(|mut group| {
                group.items.retain(|item| item.matches(&words));
                (!group.items.is_empty()).then_some(group)
            })
            .collect();
        let count: usize = groups.iter().map(|group| group.items.len()).sum();
        let cell = match self.size {
            EmojiPickerSize::Md => metrics.control_height_md,
            EmojiPickerSize::Lg => 72. * metrics.density_scale,
        };
        let font_size = 22. * metrics.density_scale;
        let title_height =
            metrics.font_sm.large * metrics.line_height_normal + 2. * metrics.space_1;
        let rem = window.rem_size();
        let on_select = self.on_select;
        let first = groups.first().map(|group| group.items[0].id.clone());

        let id = self.id.clone();
        let mut width = 0.;
        let content = with_width(&id, window, cx, |known| {
            width = known;
            div().w_full().min_w_0()
        });
        let columns = ((width / cell) as usize).max(1);

        // The places are known before the layout, so only the visible lines render.
        let mut lines: Vec<Line> = Vec::new();
        let mut top = px(0.);
        for group in &groups {
            let mut title = Some(top);
            top += length(title_height).to_pixels(rem);
            for items in group.items.chunks(columns) {
                let height = length(cell).to_pixels(rem);
                lines.push(Line {
                    keys: items
                        .iter()
                        .map(|item| (group.label.clone(), item.id.clone()))
                        .collect(),
                    title: title.take(),
                    top,
                    height,
                });
                top += height;
            }
        }
        let place = |key: &Option<Key>| {
            let key = key.as_ref()?;
            lines.iter().enumerate().find_map(|(line, item)| {
                let column = item.keys.iter().position(|item| item == key)?;
                Some((line, column))
            })
        };
        let stop = place(&active).unwrap_or((0, 0));
        let view = (-scroll.offset().y, scroll.bounds().size.height);
        let visible = |line: &Line| {
            count <= LAZY
                || (line.top + line.height > view.0 - view.1
                    && line.top < view.0 + view.1 * 2. + px(600.))
        };
        let ring = focus_visible(&focus, window);

        let mut index = 0;
        let mut sections: Vec<AnyElement> = Vec::new();
        for group in groups {
            let mut rows: Vec<AnyElement> = Vec::new();
            let mut items = group.items.into_iter().peekable();
            while items.peek().is_some() {
                let row: Vec<EmojiPickerItem> = items.by_ref().take(columns).collect();
                let line = index;
                index += 1;
                if !visible(&lines[line]) && line != stop.0 {
                    rows.push(div().h(length(cell)).into_any_element());
                    continue;
                }
                let cells: Vec<AnyElement> = row
                    .into_iter()
                    .enumerate()
                    .map(|(column, item)| {
                        let current = stop == (line, column);
                        let focused = current && ring;
                        let key = lines[line].keys[column].clone();
                        let item_id = ElementId::from((
                            ElementId::from((id.clone(), key.0.clone())),
                            key.1.clone(),
                        ));
                        let button = base::Button::new(item_id.clone())
                            .accessibility_label(item.label.clone())
                            .when(current, |this| this.track_focus(&focus))
                            .tab_stop(current)
                            .flex()
                            .items_center()
                            .justify_center()
                            .w_full()
                            .h(length(cell))
                            .rounded(length(metrics.radius_md))
                            .when(self.size == EmojiPickerSize::Lg, |this| {
                                this.p(length(metrics.space_1))
                            })
                            .text_size(length(font_size))
                            .line_height(relative(1.))
                            .cursor(CursorStyle::PointingHand)
                            .hover(|style| style.bg(color(palette.surface_muted)))
                            .on_click({
                                let (picker, on_select) = (picker.clone(), on_select.clone());
                                move |_, window, cx| {
                                    picker.update(cx, |picker, cx| {
                                        picker.active = Some(key.clone());
                                        cx.notify();
                                    });
                                    if let Some(on_select) = &on_select {
                                        on_select(&key.1, window, cx);
                                    }
                                }
                            })
                            .child(item.icon);
                        let button = focus_ring(button, focused, length(metrics.radius_md), &theme);
                        let text = TooltipText {
                            text: item.label,
                            shortcut: None,
                            side: Side::Top,
                            delay: None,
                        };
                        tooltip(&item_id, button, text, focused, window, cx)
                    })
                    .collect();
                rows.push(
                    div()
                        .grid()
                        .grid_cols(u16::try_from(columns).unwrap_or(u16::MAX))
                        .children(cells)
                        .into_any_element(),
                );
            }
            sections.push(
                div()
                    .id(group.label.clone())
                    .role(Role::Group)
                    .aria_label(group.label.clone())
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .gap(length(metrics.space_2))
                            .h(length(title_height))
                            .px(length(metrics.space_2))
                            .text_size(length(metrics.font_sm.large))
                            .line_height(relative(metrics.line_height_normal))
                            .font_weight(FontWeight(FONT_WEIGHT_MEDIUM))
                            .text_color(color(palette.text_muted))
                            .child(gpui::Text::new_inaccessible(group.label))
                            .children(group.detail),
                    )
                    .children(rows)
                    .into_any_element(),
            );
        }

        let lines = Rc::new(lines);
        let height = top.min(length(256.).to_pixels(rem));
        let field = SearchField::new(&search)
            .accessibility_label(self.search_label.clone())
            .placeholder(self.search_label)
            .size(Size::Sm);
        content
            .id(id.clone())
            .flex()
            .flex_col()
            .gap(length(metrics.space_2))
            .on_key_down({
                let (picker, lines, focus) = (picker.clone(), lines.clone(), focus);
                let search = search.clone();
                move |event: &KeyDownEvent, window, cx| {
                    let key = event.keystroke.key.as_str();
                    if event.keystroke.modifiers.modified()
                        || !focus.is_focused(window)
                        || lines.is_empty()
                        || !["right", "left", "down", "up", "home", "end"].contains(&key)
                    {
                        return;
                    }
                    cx.stop_propagation();
                    match target(&lines, stop, key) {
                        Some(place) => Picker::go(&picker, &lines, place, window, cx),
                        None => search.read(cx).input.clone().update(cx, |input, cx| {
                            input.focus(window, cx);
                        }),
                    }
                }
            })
            .child(
                div()
                    .capture_action({
                        let (picker, lines) = (picker.clone(), lines.clone());
                        move |_: &MoveDown, window, cx| {
                            if !lines.is_empty() {
                                cx.stop_propagation();
                                Picker::go(&picker, &lines, (0, 0), window, cx);
                            }
                        }
                    })
                    .on_action(move |_: &Enter, window, cx| match (&first, &on_select) {
                        (Some(first), Some(on_select)) if !query.trim().is_empty() => {
                            on_select(first, window, cx);
                        }
                        _ => cx.propagate(),
                    })
                    .child(field),
            )
            .child(if count == 0 {
                div()
                    .p(length(metrics.space_3))
                    .text_center()
                    .text_size(theme.font_size(metrics.font_sm, window))
                    .text_color(color(palette.text_muted))
                    .child(gpui::Text::new_inaccessible(self.empty_label.clone()))
                    .child(announcement(id, self.empty_label))
                    .into_any_element()
            } else {
                div()
                    .h(height)
                    .child(
                        ScrollArea::new((id, "groups"))
                            .track_scroll(&scroll)
                            .children(sections),
                    )
                    .into_any_element()
            })
    }
}

#[cfg(test)]
mod tests {
    use gpui::{SharedString, px};

    use super::{Line, target};

    #[test]
    fn keys_move_in_lines_of_different_lengths() {
        let line = |count: usize| Line {
            keys: vec![(SharedString::default(), SharedString::default()); count],
            title: None,
            top: px(0.),
            height: px(0.),
        };
        let lines = [line(4), line(2), line(3)];
        let from = |place, key| target(&lines, place, key);
        assert_eq!(from((0, 3), "right"), Some((1, 0)));
        assert_eq!(from((1, 0), "left"), Some((0, 3)));
        assert_eq!(from((0, 3), "down"), Some((1, 1)));
        assert_eq!(from((2, 2), "up"), Some((1, 1)));
        assert_eq!(from((0, 1), "up"), None);
        assert_eq!(from((2, 2), "down"), Some((2, 2)));
        assert_eq!(from((2, 2), "right"), Some((2, 2)));
        assert_eq!(from((1, 1), "home"), Some((0, 0)));
        assert_eq!(from((0, 0), "end"), Some((2, 2)));
    }
}
