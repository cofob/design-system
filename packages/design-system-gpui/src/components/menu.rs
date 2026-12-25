//! The items, the keyboard, and the panels of a dropdown menu, a context menu, and a menu bar.

use std::{rc::Rc, time::Duration};

use gpui::{
    AnyElement, App, Bounds, CursorStyle, ElementId, Entity, FocusHandle, InteractiveElement as _,
    IntoElement, KeyBinding, KeyDownEvent, ParentElement as _, Pixels, Point, Role, ScrollHandle,
    SharedString, StatefulInteractiveElement as _, Styled as _, Task, Window,
    accesskit::{HasPopup, Toggled},
    actions, div,
    prelude::FluentBuilder as _,
    px,
};
use gpui_kit::base::{A11yDisabledExt as _, ElementExt as _, TestSupportExt as _, actions::Cancel};

use crate::{
    Icon,
    components::{
        floating::{Place, floating, panel},
        open_state::Handler,
        popover::appear,
        rows::Typeahead,
        scroll_area::scrollbar,
        tooltip::Side,
    },
    icons, shortcut,
    theme::{Size, Theme, color, length, mix},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

actions!(cofob_menu, [LeaveMenu, LeaveMenuBack]);

/// Enter goes to the menu, and Tab continues from the element that opened it.
const CONTEXT: &str = "CofobPanel CofobMenu";
/// The time until a submenu opens under a pointer that rests on its item.
const HOVER_DELAY: Duration = Duration::from_millis(100);
/// The time in which the pointer can cross other items on its way to the submenu.
const CROSSING: Duration = Duration::from_millis(300);
const CROSSING_TOLERANCE: Pixels = px(4.);

pub(crate) fn init(cx: &mut App) {
    cx.bind_keys([
        KeyBinding::new("tab", LeaveMenu, Some("CofobMenu")),
        KeyBinding::new("shift-tab", LeaveMenuBack, Some("CofobMenu")),
    ]);
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub(crate) enum Check {
    None,
    Checkbox(bool),
    Radio(bool),
}

/// An action in a menu.
#[derive(Clone)]
pub struct MenuItem {
    pub(crate) id: SharedString,
    pub(crate) label: SharedString,
    icon: Option<Rc<[u8]>>,
    sign: Option<SharedString>,
    pub(crate) shortcut: Option<SharedString>,
    href: Option<SharedString>,
    pub(crate) disabled: bool,
    destructive: bool,
    keep_open: bool,
    pub(crate) check: Check,
    pub(crate) submenu: Vec<MenuEntry>,
}

impl MenuItem {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            icon: None,
            sign: None,
            shortcut: None,
            href: None,
            disabled: false,
            destructive: false,
            keep_open: false,
            check: Check::None,
            submenu: Vec::new(),
        }
    }

    /// The text of an SVG file.
    pub fn icon(mut self, icon: impl AsRef<[u8]>) -> Self {
        self.icon = Some(icon.as_ref().into());
        self
    }

    /// An emoji before the label, in place of an icon.
    pub fn leading(mut self, leading: impl Into<SharedString>) -> Self {
        self.sign = Some(leading.into());
        self
    }

    /// The keys that do the same, such as `mod+c`. The menu only shows them, except in the system menu of macOS.
    pub fn shortcut(mut self, shortcut: impl Into<SharedString>) -> Self {
        self.shortcut = Some(shortcut.into());
        self
    }

    /// Opens this address.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// The action removes something.
    pub fn destructive(mut self, destructive: bool) -> Self {
        self.destructive = destructive;
        self
    }

    /// The menu stays open after a click.
    pub fn keep_open(mut self, keep_open: bool) -> Self {
        self.keep_open = keep_open;
        self
    }

    /// An item that turns something on and off.
    pub fn checkbox(mut self, checked: bool) -> Self {
        self.check = Check::Checkbox(checked);
        self
    }

    /// One of several values.
    pub fn radio(mut self, checked: bool) -> Self {
        self.check = Check::Radio(checked);
        self
    }

    /// The items of a menu next to this one.
    pub fn submenu<T: Into<MenuEntry>>(mut self, items: impl IntoIterator<Item = T>) -> Self {
        self.submenu = items.into_iter().map(Into::into).collect();
        self
    }
}

/// Items between two lines.
#[derive(Clone)]
pub struct MenuGroup {
    pub(crate) label: Option<SharedString>,
    pub(crate) items: Vec<MenuItem>,
}

impl MenuGroup {
    pub fn new(items: impl IntoIterator<Item = MenuItem>) -> Self {
        Self {
            label: None,
            items: items.into_iter().collect(),
        }
    }

    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }
}

/// An item or a group.
#[derive(Clone)]
pub enum MenuEntry {
    Item(MenuItem),
    Group(MenuGroup),
}

impl From<MenuItem> for MenuEntry {
    fn from(item: MenuItem) -> Self {
        Self::Item(item)
    }
}

impl From<MenuGroup> for MenuEntry {
    fn from(group: MenuGroup) -> Self {
        Self::Group(group)
    }
}

fn items(entries: &[MenuEntry]) -> Vec<&MenuItem> {
    entries
        .iter()
        .flat_map(|entry| match entry {
            MenuEntry::Item(item) => std::slice::from_ref(item),
            MenuEntry::Group(group) => &group.items,
        })
        .collect()
}

pub(crate) type SelectHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// An open menu. The first one is the menu itself, or the bar.
#[derive(Default)]
struct Level {
    /// A submenu has its own focus, because a screen reader reads the items of the focused menu.
    focus: Option<FocusHandle>,
    active: Option<usize>,
    scroll: ScrollHandle,
    bounds: Bounds<Pixels>,
    items: Vec<Bounds<Pixels>>,
}

#[derive(Default)]
pub(crate) struct MenuState {
    levels: Vec<Level>,
    typeahead: Typeahead,
    hover: Option<Task<()>>,
    /// The item whose submenu opens soon.
    hovered: Option<(usize, usize)>,
    /// The item whose submenu the pointer opened without a click.
    opened_by_hover: Option<(usize, usize)>,
    /// The last position of the pointer before it moved to the submenu.
    origin: Point<Pixels>,
    /// The menu opens with the last item.
    pub(crate) from_end: bool,
}

impl MenuState {
    pub(crate) fn close_submenus(&mut self) {
        self.close_to(0);
    }

    fn close_to(&mut self, level: usize) {
        self.hover = None;
        self.hovered = None;
        self.levels.truncate(level + 1);
    }

    /// Whether the pointer moves to the submenu, so that other items on the way do not close it.
    fn crosses(&self, level: usize, position: Point<Pixels>) -> bool {
        let Some(submenu) = self.levels.get(level + 1).map(|level| level.bounds) else {
            return false;
        };
        let origin = self.origin;
        let edge = if submenu.left() >= origin.x {
            submenu.left()
        } else {
            submenu.right()
        };
        let progress = (position.x - origin.x) / (edge - origin.x);
        progress > 0.
            && progress <= 1.
            && position.y >= origin.y + (submenu.top() - origin.y) * progress - CROSSING_TOLERANCE
            && position.y
                <= origin.y + (submenu.bottom() - origin.y) * progress + CROSSING_TOLERANCE
    }
}

/// What all parts of a menu need.
#[derive(Clone)]
pub(crate) struct Menu {
    pub(crate) id: ElementId,
    pub(crate) label: SharedString,
    pub(crate) entries: Rc<[MenuEntry]>,
    pub(crate) size: Size,
    /// The first level is a bar and stays on the screen.
    pub(crate) bar: bool,
    pub(crate) state: Entity<MenuState>,
    pub(crate) focus: FocusHandle,
    pub(crate) on_select: Option<SelectHandler>,
    /// Closes the menu and returns the focus.
    pub(crate) close: Handler,
}

impl Menu {
    pub(crate) fn state(id: &ElementId, window: &mut Window, cx: &mut App) -> Entity<MenuState> {
        window.use_keyed_state((id.clone(), "menu"), cx, |_, _| MenuState {
            levels: vec![Level::default()],
            ..MenuState::default()
        })
    }

    /// The items of an open level.
    fn items(&self, level: usize, cx: &App) -> Vec<&MenuItem> {
        let levels = &self.state.read(cx).levels;
        let mut list = items(&self.entries);
        for level in levels.iter().take(level) {
            let item = level.active.and_then(|active| list.get(active).copied());
            list = item.map_or_else(Vec::new, |item| items(&item.submenu));
        }
        list
    }

    /// The next item that is not disabled.
    fn step(&self, level: usize, from: Option<usize>, forward: bool, cx: &App) -> Option<usize> {
        let items = self.items(level, cx);
        let count = items.len();
        let start = match (from, forward) {
            (Some(from), _) => from,
            (None, true) => count.checked_sub(1)?,
            (None, false) => 0,
        };
        (1..=count)
            .map(|offset| {
                if forward {
                    (start + offset) % count
                } else {
                    (start + count - offset) % count
                }
            })
            .find(|index| !items[*index].disabled)
    }

    /// Starts with the first or the last item.
    pub(crate) fn reset(&self, cx: &mut App) {
        let from_end = self.state.update(cx, |state, _| {
            state.levels = vec![Level::default()];
            state.opened_by_hover = None;
            state.hover = None;
            std::mem::take(&mut state.from_end)
        });
        let first = self.step(0, None, !from_end, cx);
        self.activate(0, first, cx);
    }

    fn activate(&self, level: usize, index: Option<usize>, cx: &mut App) {
        self.state.update(cx, |state, cx| {
            state.close_to(level);
            let level = &mut state.levels[level];
            level.active = index;
            if let Some(item) = index.and_then(|index| level.items.get(index)) {
                reveal(&level.scroll, *item);
            }
            cx.notify();
        });
    }

    fn active(&self, level: usize, cx: &App) -> Option<usize> {
        self.state.read(cx).levels.get(level)?.active
    }

    fn focus_of(&self, level: usize, cx: &App) -> FocusHandle {
        let focus = self.state.read(cx).levels[level].focus.clone();
        focus.unwrap_or_else(|| self.focus.clone())
    }

    /// The level whose items the keys change. A submenu that the pointer opened has no highlighted item yet.
    fn current(&self, cx: &App) -> usize {
        let levels = &self.state.read(cx).levels;
        match levels.len() - 1 {
            last if last > 0 && levels[last].active.is_none() => last - 1,
            last => last,
        }
    }

    /// Moves the focus to the menu that the keys change.
    fn follow(&self, window: &mut Window, cx: &mut App) {
        let focus = self.focus_of(self.current(cx), cx);
        if self.focus.contains_focused(window, cx) && !focus.is_focused(window) {
            focus.focus(window, cx);
        }
    }

    pub(crate) fn is_submenu_open(&self, cx: &App) -> bool {
        self.state.read(cx).levels.len() > 1
    }

    pub(crate) fn close_submenus(&self, window: &mut Window, cx: &mut App) {
        self.state.update(cx, |state, cx| {
            state.close_submenus();
            cx.notify();
        });
        self.follow(window, cx);
    }

    /// Whether the position is in one of the open menus.
    pub(crate) fn contains(&self, position: Point<Pixels>, cx: &App) -> bool {
        let mut levels = self.state.read(cx).levels.iter();
        levels.any(|level| level.bounds.contains(&position))
    }

    /// `first` highlights the first item of the submenu.
    fn open_submenu(&self, level: usize, index: usize, first: Option<bool>, cx: &mut App) -> bool {
        let items = self.items(level, cx);
        let has_submenu = items
            .get(index)
            .is_some_and(|item| !item.submenu.is_empty() && !item.disabled);
        if !has_submenu {
            return false;
        }
        self.activate(level, Some(index), cx);
        self.state.update(cx, |state, cx| {
            state.levels.push(Level {
                focus: Some(cx.focus_handle()),
                ..Level::default()
            });
        });
        if let Some(first) = first {
            let index = self.step(level + 1, None, first, cx);
            self.activate(level + 1, index, cx);
        }
        true
    }

    fn choose(&self, level: usize, index: usize, window: &mut Window, cx: &mut App) {
        let Some(item) = self.items(level, cx).get(index).copied().cloned() else {
            return;
        };
        if item.disabled || self.open_submenu(level, index, Some(true), cx) {
            return;
        }
        if !item.keep_open {
            // The focus returns first, so that the action can open a dialog.
            (self.close)(window, cx);
        }
        if let Some(on_select) = &self.on_select {
            on_select(&item.id, window, cx);
        }
        if let Some(href) = &item.href {
            cx.open_url(href);
        }
    }

    fn click(&self, level: usize, index: usize, window: &mut Window, cx: &mut App) {
        let state = self.state.read(cx);
        let open = state.levels.len() > level + 1 && state.levels[level].active == Some(index);
        let by_hover = state.opened_by_hover == Some((level, index));
        self.state
            .update(cx, |state, _| state.opened_by_hover = None);
        self.focus.focus(window, cx);
        // The first click after the pointer opened the submenu keeps it open.
        if open && !by_hover {
            self.activate(level, Some(index), cx);
        } else if !open {
            self.choose(level, index, window, cx);
        }
        self.follow(window, cx);
    }

    fn hover(
        &self,
        level: usize,
        index: usize,
        position: Point<Pixels>,
        window: &mut Window,
        cx: &mut App,
    ) {
        let state = self.state.read(cx);
        let is_open = state.levels.len() > level + 1;
        let is_active = state.levels[level].active == Some(index);
        if self.bar && level == 0 {
            // The pointer changes the menu of a bar only while one is open.
            if is_open && !is_active && self.open_submenu(level, index, Some(true), cx) {
                self.state.update(cx, |state, _| {
                    state.opened_by_hover = Some((level, index));
                });
                self.follow(window, cx);
            }
            return;
        }
        if is_open && is_active {
            self.state.update(cx, |state, _| {
                state.origin = position;
                state.hover = None;
                state.hovered = None;
            });
            return;
        }
        let crosses = state.crosses(level, position);
        if !crosses {
            let same = state.hovered == Some((level, index)) || (is_active && !is_open);
            self.state.update(cx, |state, _| state.origin = position);
            if same && self.state.read(cx).hovered.is_some() {
                return;
            }
            if !is_active || is_open {
                self.activate(level, Some(index), cx);
                self.follow(window, cx);
            }
        }
        let has_submenu = self
            .items(level, cx)
            .get(index)
            .is_some_and(|item| !item.submenu.is_empty());
        if !crosses && !has_submenu {
            return;
        }
        let menu = self.clone();
        let task = window.spawn(cx, async move |cx| {
            let delay = if crosses { CROSSING } else { HOVER_DELAY };
            cx.background_executor().timer(delay).await;
            cx.update(|window, cx| {
                if crosses {
                    menu.activate(level, Some(index), cx);
                }
                if menu.open_submenu(level, index, None, cx) {
                    menu.state.update(cx, |state, _| {
                        state.opened_by_hover = Some((level, index));
                    });
                }
                menu.follow(window, cx);
            })
            .ok();
        });
        self.state.update(cx, |state, _| {
            state.hovered = (!crosses).then_some((level, index));
            state.hover = Some(task);
        });
    }

    /// Moves between the items of a bar. While a menu is open, it opens the next one.
    fn move_in_bar(&self, forward: bool, cx: &mut App) {
        let is_open = self.is_submenu_open(cx);
        let next = self.step(0, self.active(0, cx), forward, cx);
        self.activate(0, next, cx);
        if let Some(next) = next.filter(|_| is_open) {
            self.open_submenu(0, next, Some(true), cx);
        }
    }

    fn escape(&self, window: &mut Window, cx: &mut App) -> bool {
        let last = self.state.read(cx).levels.len() - 1;
        if last > 0 {
            let active = self.active(last - 1, cx);
            self.activate(last - 1, active, cx);
            self.follow(window, cx);
        } else if self.bar {
            return false;
        } else {
            (self.close)(window, cx);
        }
        true
    }

    /// Returns whether the key is for the menu.
    pub(crate) fn key(&self, event: &KeyDownEvent, window: &mut Window, cx: &mut App) -> bool {
        let level = self.current(cx);
        let active = self.active(level, cx);
        let in_bar = self.bar && level == 0;
        let keystroke = &event.keystroke;
        if keystroke.modifiers.control || keystroke.modifiers.platform || keystroke.modifiers.alt {
            return false;
        }
        match keystroke.key.as_str() {
            "escape" => return self.escape(window, cx),
            "home" => self.activate(level, self.step(level, None, true, cx), cx),
            "end" => self.activate(level, self.step(level, None, false, cx), cx),
            "right" if in_bar => self.move_in_bar(true, cx),
            "left" if in_bar => self.move_in_bar(false, cx),
            key @ ("down" | "up") if in_bar => {
                if let Some(active) = active {
                    self.open_submenu(level, active, Some(key == "down"), cx);
                }
            }
            "down" => self.activate(level, self.step(level, active, true, cx), cx),
            "up" => self.activate(level, self.step(level, active, false, cx), cx),
            "right" => {
                let opened =
                    active.is_some_and(|active| self.open_submenu(level, active, Some(true), cx));
                if !opened && self.bar {
                    self.move_in_bar(true, cx);
                }
            }
            "left" if self.bar && level == 1 => self.move_in_bar(false, cx),
            "left" if level > 0 => {
                let active = self.active(level - 1, cx);
                self.activate(level - 1, active, cx);
            }
            "left" => {}
            "enter" | "space" => {
                if let Some(active) = active {
                    self.choose(level, active, window, cx);
                }
            }
            _ => {
                let items = self.items(level, cx);
                let enabled: Vec<usize> = (0..items.len())
                    .filter(|index| !items[*index].disabled)
                    .collect();
                let labels: Vec<SharedString> = enabled
                    .iter()
                    .map(|index| items[*index].label.clone())
                    .collect();
                let current = enabled.iter().position(|index| Some(*index) == active);
                let found = self.state.update(cx, |state, _| {
                    state.typeahead.find(keystroke, &labels, current)
                });
                let Some(found) = found else {
                    return false;
                };
                self.activate(level, Some(enabled[found]), cx);
            }
        }
        self.follow(window, cx);
        true
    }

    /// The focus and the keyboard for the first level.
    pub(crate) fn root<E>(&self, element: E) -> E
    where
        E: gpui::InteractiveElement,
    {
        let menu = Rc::new(self.clone());
        let (cancel, next, previous) = (menu.clone(), menu.clone(), menu.clone());
        element
            .key_context(CONTEXT)
            .on_action(move |_: &Cancel, window, cx| {
                if !cancel.escape(window, cx) {
                    cx.propagate();
                }
            })
            // The focus returns first, so that Tab continues from there.
            .on_action(move |_: &LeaveMenu, window, cx| {
                next.close_submenus(window, cx);
                (next.close)(window, cx);
                window.focus_next(cx);
            })
            .on_action(move |_: &LeaveMenuBack, window, cx| {
                previous.close_submenus(window, cx);
                (previous.close)(window, cx);
                window.focus_prev(cx);
            })
            .on_key_down(move |event, window, cx| {
                if menu.focus.contains_focused(window, cx) && menu.key(event, window, cx) {
                    cx.stop_propagation();
                }
            })
    }

    /// An open menu and the submenu next to it.
    pub(crate) fn render(
        &self,
        level: usize,
        place: Place,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let rem = window.rem_size();
        let viewport = window.viewport_size();
        let margin = length(32.).to_pixels(rem);
        let id = ElementId::from((self.id.clone(), format!("menu-{level}")));
        let (scroll, active, item_bounds, bounds) = {
            let level = &self.state.read(cx).levels[level];
            (
                level.scroll.clone(),
                level.active,
                level.items.clone(),
                level.bounds,
            )
        };
        let submenu_open = self.state.read(cx).levels.len() > level + 1;

        let (entries, label): (Vec<MenuEntry>, SharedString) = if level == 0 {
            (self.entries.to_vec(), self.label.clone())
        } else {
            let parent = self.items(level - 1, cx);
            self.active(level - 1, cx)
                .and_then(|active| parent.get(active).copied())
                .map(|item| (item.submenu.clone(), item.label.clone()))
                .unwrap_or_default()
        };
        let line = || {
            div()
                .flex_none()
                .h(px(1.))
                .my(length(metrics.space_1))
                .bg(color(palette.border))
                .into_any_element()
        };
        let mut rows: Vec<AnyElement> = Vec::new();
        let mut index = 0;
        for (position, entry) in entries.iter().enumerate() {
            match entry {
                MenuEntry::Item(item) => {
                    rows.push(self.item(level, index, item, active, submenu_open, window, cx));
                    index += 1;
                }
                MenuEntry::Group(group) => {
                    if position > 0 {
                        rows.push(line());
                    }
                    let mut children = Vec::new();
                    for item in &group.items {
                        children.push(self.item(
                            level,
                            index,
                            item,
                            active,
                            submenu_open,
                            window,
                            cx,
                        ));
                        index += 1;
                    }
                    rows.push(
                        div()
                            .id(("group", position))
                            .role(Role::Group)
                            .flex()
                            .flex_col()
                            .flex_none()
                            .when_some(group.label.clone(), |this, label| {
                                this.aria_label(label.clone()).child(
                                    div()
                                        .px(length(self.inline_padding(false, &theme)))
                                        .py(length(metrics.space_1))
                                        .text_size(length(metrics.font_sm.large))
                                        .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                                        .text_color(color(palette.text_muted))
                                        .child(label),
                                )
                            })
                            .children(children)
                            .into_any_element(),
                    );
                    if matches!(entries.get(position + 1), Some(MenuEntry::Item(_))) {
                        rows.push(line());
                    }
                }
            }
        }

        let submenu = active.filter(|_| submenu_open).and_then(|active| {
            let item = item_bounds.get(active)?;
            // The first item stands next to the item that opens the menu.
            let inset = length(metrics.space_2).to_pixels(rem) + px(1.);
            let anchor = Bounds::from_corners(
                gpui::point(bounds.left(), item.top() - inset),
                gpui::point(bounds.right(), item.bottom()),
            );
            Some(self.render(
                level + 1,
                Place::Side(anchor, Side::Right, px(0.)),
                window,
                cx,
            ))
        });
        let content = panel(&theme)
            .id(id.clone())
            .role(Role::Menu)
            .aria_label(label)
            .relative()
            .flex()
            .flex_col()
            .min_w(length(192. * metrics.density_scale))
            .max_w(length(384.).to_pixels(rem).min(viewport.width - margin))
            .max_h(length(384.).to_pixels(rem).min(viewport.height - margin))
            .on_prepaint({
                let state = self.state.clone();
                move |bounds, _, cx| {
                    state.update(cx, |state, cx| {
                        let Some(level) = state.levels.get_mut(level) else {
                            return;
                        };
                        if level.bounds != bounds {
                            level.bounds = bounds;
                            cx.notify();
                        }
                    });
                }
            })
            .child(
                div()
                    .id("items")
                    .flex()
                    .flex_col()
                    .min_h_0()
                    .p(length(metrics.space_2))
                    .overflow_y_scroll()
                    .track_scroll(&scroll)
                    .children(rows),
            )
            .child(scrollbar(id.clone(), &scroll, &theme));
        let content = if level == 0 {
            self.root(content.track_focus(&self.focus).tab_stop(false))
        } else {
            content
                .track_focus(&self.focus_of(level, cx))
                .tab_stop(false)
        };
        let content = content.children(submenu);
        floating(
            place,
            appear((id, "enter").into(), content, metrics.space_1, cx),
        )
        .into_any_element()
    }

    fn inline_padding(&self, bar: bool, theme: &Theme) -> f32 {
        match self.size {
            // A small bar is only lower.
            Size::Sm if !bar => theme.metrics.space_2,
            Size::Sm | Size::Md => theme.metrics.space_3,
            Size::Lg => theme.metrics.space_4,
        }
    }

    #[expect(clippy::too_many_arguments, reason = "the menu calls it in two places")]
    fn item(
        &self,
        level: usize,
        index: usize,
        item: &MenuItem,
        active: Option<usize>,
        submenu_open: bool,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let bar = self.bar && level == 0;
        let (height, padding_block) = match self.size {
            Size::Sm => (metrics.row_height_sm, metrics.control_padding_block_sm),
            Size::Md => (metrics.row_height_md, metrics.control_padding_block_md),
            Size::Lg => (metrics.row_height_lg, metrics.control_padding_block_lg),
        };
        let font = match self.size {
            Size::Sm => metrics.font_sm,
            Size::Md => metrics.font_md,
            Size::Lg => metrics.font_lg,
        }
        .large;
        let palette = theme.palette;
        let active = active == Some(index);
        let expanded = active && submenu_open;
        let focused = self.focus_of(level, cx).is_focused(window);
        // The item of a bar has the highlight only while its menu is open.
        let highlighted = if bar { expanded } else { active };
        let ring = active && !submenu_open && focused && window.last_input_was_keyboard();
        let back = color(palette.surface_raised);
        let (text, highlight) = if item.destructive {
            (palette.danger, palette.danger_surface)
        } else if highlighted {
            (palette.accent, palette.accent_soft)
        } else {
            (palette.text, palette.accent_soft)
        };
        let opacity = if item.disabled { 0.55 } else { 1. };
        let text = mix(back, color(text), opacity);
        let muted = if highlighted {
            text
        } else {
            mix(back, color(palette.text_muted), opacity)
        };
        let (accent, soft) = (color(palette.accent), color(palette.accent_soft));
        let has_submenu = !item.submenu.is_empty();
        let menu = Rc::new(self.clone());
        let (hover, bounds) = (menu.clone(), self.state.clone());
        let keys = item.shortcut.as_ref().map(|keys| shortcut::format(keys));
        div()
            .id((self.id.clone(), format!("{}-item", item.id)))
            .test_support()
            .role(match item.check {
                Check::None => Role::MenuItem,
                Check::Checkbox(_) => Role::MenuItemCheckBox,
                Check::Radio(_) => Role::MenuItemRadio,
            })
            .aria_label(item.label.clone())
            .when(active && focused, |this| this.aria_active_descendant())
            .map(|this| match item.check {
                Check::None => this,
                Check::Checkbox(checked) | Check::Radio(checked) => this.aria_toggled(if checked {
                    Toggled::True
                } else {
                    Toggled::False
                }),
            })
            .when(has_submenu, |this| {
                this.aria_expanded(expanded)
                    .a11y_synthetic_children(|node| {
                        node.parent_node().set_has_popup(HasPopup::Menu);
                    })
            })
            .when_some(keys.clone(), |this, keys| {
                this.a11y_synthetic_children(move |node| {
                    node.parent_node().set_keyboard_shortcut(keys.clone());
                })
            })
            .relative()
            .flex()
            .flex_none()
            .items_center()
            .gap(length(metrics.space_2))
            .rounded(length(metrics.radius_sm))
            .px(length(self.inline_padding(bar, &theme)))
            .text_size(length(font))
            .text_color(text)
            .map(|this| {
                if bar {
                    this.h(theme.control_height(self.size))
                        .whitespace_nowrap()
                        .when(!item.disabled, |this| {
                            this.hover(|style| style.bg(soft).text_color(accent))
                        })
                } else {
                    this.min_h(length(height)).py(length(padding_block))
                }
            })
            .when(highlighted, |this| this.bg(color(highlight)))
            .cursor(if item.disabled {
                CursorStyle::Arrow
            } else {
                CursorStyle::PointingHand
            })
            .on_prepaint(move |place, _, cx| {
                bounds.update(cx, |state, _| {
                    if let Some(level) = state.levels.get_mut(level) {
                        if level.items.len() <= index {
                            level.items.resize(index + 1, Bounds::default());
                        }
                        level.items[index] = place;
                    }
                });
            })
            .when(!item.disabled, |this| {
                this.on_mouse_move(move |event, window, cx| {
                    hover.hover(level, index, event.position, window, cx);
                })
                .on_click(move |_, window, cx| menu.click(level, index, window, cx))
            })
            .map(|this| match item.check {
                Check::None => this,
                Check::Checkbox(checked) => this.child(
                    div()
                        .flex()
                        .flex_none()
                        .justify_center()
                        .w(length(16.))
                        .when(checked, |this| {
                            this.child(Icon::new(icons::CHOICE_CHECK).size(16.))
                        }),
                ),
                Check::Radio(checked) => this.child(
                    div()
                        .flex_none()
                        .mx(length(4.))
                        .size(length(8.))
                        .rounded_full()
                        .when(checked, |this| this.bg(text)),
                ),
            })
            .when_some(item.icon.clone(), |this, icon| {
                this.child(Icon::new(icon).size(font))
            })
            .when_some(item.sign.clone(), |this, sign| {
                this.child(div().flex_none().child(sign))
            })
            .child(div().flex_auto().min_w_0().child(item.label.clone()))
            .when_some(keys, |this, keys| {
                this.child(
                    div()
                        .flex_none()
                        .ml(length(metrics.space_4))
                        .text_size(length(metrics.font_sm.large))
                        .text_color(muted)
                        .child(keys),
                )
            })
            .when(has_submenu && !bar, |this| {
                this.child(Icon::new(icons::CHEVRON_DOWN).size(8.).turned(0.75))
            })
            .when(ring, |this| {
                this.child(
                    div()
                        .absolute()
                        .inset_0()
                        .border_2()
                        .border_color(color(palette.focus))
                        .rounded(length(metrics.radius_sm)),
                )
            })
            .a11y_disabled(item.disabled)
            .into_any_element()
    }

    /// The items of the first level in a row.
    pub(crate) fn bar_items(&self, window: &mut Window, cx: &mut App) -> Vec<AnyElement> {
        let active = self.active(0, cx);
        let submenu_open = self.is_submenu_open(cx);
        let list = items(&self.entries);
        (0..list.len())
            .map(|index| self.item(0, index, list[index], active, submenu_open, window, cx))
            .collect()
    }

    /// The open menu of a bar.
    pub(crate) fn bar_menu(&self, window: &mut Window, cx: &mut App) -> Option<AnyElement> {
        let active = self.active(0, cx)?;
        let anchor = *self.state.read(cx).levels[0].items.get(active)?;
        self.is_submenu_open(cx).then(|| {
            let gap = px(4.);
            self.render(1, Place::Side(anchor, Side::Bottom, gap), window, cx)
        })
    }

    /// The bar starts with its first item.
    pub(crate) fn start_bar(&self, cx: &mut App) {
        if self.active(0, cx).is_none() {
            let first = self.step(0, None, true, cx);
            self.state
                .update(cx, |state, _| state.levels[0].active = first);
        }
    }

    /// The place of the bar, for a press outside.
    pub(crate) fn bar_bounds(&self, bounds: Bounds<Pixels>, cx: &mut App) {
        self.state
            .update(cx, |state, _| state.levels[0].bounds = bounds);
    }
}

/// Scrolls so that the item is in the visible part.
fn reveal(scroll: &ScrollHandle, item: Bounds<Pixels>) {
    let view = scroll.bounds();
    let mut offset = scroll.offset();
    if item.top() < view.top() {
        offset.y += view.top() - item.top();
    } else if item.bottom() > view.bottom() {
        offset.y -= item.bottom() - view.bottom();
    } else {
        return;
    }
    scroll.set_offset(offset);
}

/// The builder functions that all menus have.
macro_rules! menu_props {
    ($name:ident) => {
        impl $name {
            /// Adds an item or a group.
            pub fn item(mut self, item: impl Into<$crate::components::menu::MenuEntry>) -> Self {
                self.entries.push(item.into());
                self
            }

            pub fn items<T: Into<$crate::components::menu::MenuEntry>>(
                mut self,
                items: impl IntoIterator<Item = T>,
            ) -> Self {
                self.entries.extend(items.into_iter().map(Into::into));
                self
            }

            pub fn size(mut self, size: $crate::theme::Size) -> Self {
                self.size = size;
                self
            }

            /// Gets the identifier of the selected item.
            pub fn on_select(
                mut self,
                handler: impl Fn(&gpui::SharedString, &mut gpui::Window, &mut gpui::App) + 'static,
            ) -> Self {
                self.on_select = Some(std::rc::Rc::new(handler));
                self
            }
        }
    };
}
pub(crate) use menu_props;
