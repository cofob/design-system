use std::{
    rc::{Rc, Weak},
    time::Duration,
};

use gpui::{
    AnyElement, App, AppContext as _, ClickEvent, Context, CursorStyle, DragMoveEvent, ElementId,
    Entity, FocusHandle, Focusable as _, FontWeight, InteractiveElement as _, IntoElement,
    KeyDownEvent, Length, MouseButton, ParentElement as _, Pixels, Point, Render, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Subscription, Window, div,
    prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base::{
    self, A11yDisabledExt as _, ElementExt as _, TestSupportExt as _,
    input::{Escape, InputAccessibility, InputBase, InputEvent, InputState, SelectAll},
};

use crate::{
    Icon,
    components::{
        checkbox_group::ValuesHandler,
        radio_group::{ValueHandler, option_id},
        rows::{Row, RowsMemory, Selecting},
        rows_area::{RenderRow, RowsArea, is_lazy, rows_area},
        text_field::editor_style,
        tooltip::{Side, TooltipText, tooltip},
        tree_items::{
            TreeAction, TreeDirection, TreeItem, TreeMove, TreePlace, collect_ids, expand_parents,
            find_path, find_tree_move,
        },
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

type MoveHandler = Rc<dyn Fn(&TreeMove, &mut Window, &mut App)>;
type MoveFilter = Rc<dyn Fn(&TreeMove) -> bool>;
type RenameHandler = Rc<dyn Fn(&SharedString, &str, &mut Window, &mut App)>;
type RenamingHandler = Rc<dyn Fn(Option<&SharedString>, &mut Window, &mut App)>;
type MenuHandler = Rc<dyn Fn(&SharedString, Point<Pixels>, &mut Window, &mut App)>;

/// Nested items that open and close, with selection, new names in place, and moving.
#[derive(IntoElement)]
pub struct Tree {
    id: ElementId,
    label: SharedString,
    items: Rc<[TreeItem]>,
    value: Option<Vec<SharedString>>,
    default_value: Vec<SharedString>,
    multiple: bool,
    expanded: Option<Vec<SharedString>>,
    default_expanded: Vec<SharedString>,
    renaming: Option<Option<SharedString>>,
    rename_label: SharedString,
    typeahead: bool,
    max_height: Option<Length>,
    on_value_change: Option<ValuesHandler>,
    on_expanded_change: Option<ValuesHandler>,
    on_open: Option<ValueHandler>,
    on_rename: Option<RenameHandler>,
    on_renaming_change: Option<RenamingHandler>,
    on_move: Option<MoveHandler>,
    can_move: Option<MoveFilter>,
    on_item_context_menu: Option<MenuHandler>,
}

impl Tree {
    /// The label is the name of the tree for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            items: Rc::default(),
            value: None,
            default_value: Vec::new(),
            multiple: false,
            expanded: None,
            default_expanded: Vec::new(),
            renaming: None,
            rename_label: "New name".into(),
            typeahead: true,
            max_height: None,
            on_value_change: None,
            on_expanded_change: None,
            on_open: None,
            on_rename: None,
            on_renaming_change: None,
            on_move: None,
            can_move: None,
            on_item_context_menu: None,
        }
    }

    /// Keep many items in an `Rc`, so that a new frame does not copy them.
    pub fn items(mut self, items: impl Into<Rc<[TreeItem]>>) -> Self {
        self.items = items.into();
        self
    }

    /// Sets the selected items from outside. Update them in [`Tree::on_value_change`].
    pub fn value<T: Into<SharedString>>(mut self, value: impl IntoIterator<Item = T>) -> Self {
        self.value = Some(value.into_iter().map(Into::into).collect());
        self
    }

    /// The first selected items, when the tree keeps them.
    pub fn default_value<T: Into<SharedString>>(
        mut self,
        value: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_value = value.into_iter().map(Into::into).collect();
        self
    }

    /// Allows several selected items, with Shift and with Ctrl or Command.
    pub fn multiple(mut self, multiple: bool) -> Self {
        self.multiple = multiple;
        self
    }

    /// Sets the open items from outside. Update them in [`Tree::on_expanded_change`].
    pub fn expanded<T: Into<SharedString>>(
        mut self,
        expanded: impl IntoIterator<Item = T>,
    ) -> Self {
        self.expanded = Some(expanded.into_iter().map(Into::into).collect());
        self
    }

    /// The first open items, when the tree keeps them. The parents of the selected items are open too.
    pub fn default_expanded<T: Into<SharedString>>(
        mut self,
        expanded: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_expanded = expanded.into_iter().map(Into::into).collect();
        self
    }

    /// Sets from outside which name the person edits. Update it in [`Tree::on_renaming_change`].
    pub fn renaming(mut self, id: Option<SharedString>) -> Self {
        self.renaming = Some(id);
        self
    }

    /// The name of the input for a new name. The default is "New name".
    pub fn rename_label(mut self, label: impl Into<SharedString>) -> Self {
        self.rename_label = label.into();
        self
    }

    /// Whether letters move to an item. Turn it off to use them as shortcuts.
    pub fn typeahead(mut self, typeahead: bool) -> Self {
        self.typeahead = typeahead;
        self
    }

    /// The tree scrolls if it is higher. With many items, only the visible ones render then.
    pub fn max_height(mut self, height: impl Into<Length>) -> Self {
        self.max_height = Some(height.into());
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(&[SharedString], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }

    pub fn on_expanded_change(
        mut self,
        handler: impl Fn(&[SharedString], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_expanded_change = Some(Rc::new(handler));
        self
    }

    /// Runs after Enter or a double click. Without it, both open and close the item.
    pub fn on_open(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_open = Some(Rc::new(handler));
        self
    }

    /// Lets the person change the names with F2 or a double click. The handler gets the item and the new name.
    pub fn on_rename(
        mut self,
        handler: impl Fn(&SharedString, &str, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_rename = Some(Rc::new(handler));
        self
    }

    pub fn on_renaming_change(
        mut self,
        handler: impl Fn(Option<&SharedString>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_renaming_change = Some(Rc::new(handler));
        self
    }

    /// Lets the person move items with the pointer, or with Alt and the arrow keys.
    pub fn on_move(mut self, handler: impl Fn(&TreeMove, &mut Window, &mut App) + 'static) -> Self {
        self.on_move = Some(Rc::new(handler));
        self
    }

    /// Returns false for a place that is not allowed.
    pub fn can_move(mut self, allowed: impl Fn(&TreeMove) -> bool + 'static) -> Self {
        self.can_move = Some(Rc::new(allowed));
        self
    }

    /// Runs after a right click or the menu key, with the place of the menu. The item is selected already.
    pub fn on_item_context_menu(
        mut self,
        handler: impl Fn(&SharedString, Point<Pixels>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_item_context_menu = Some(Rc::new(handler));
        self
    }
}

/// A visible row.
#[derive(Clone)]
struct TreeRow {
    id: SharedString,
    label: SharedString,
    icon: Option<Rc<[u8]>>,
    actions: Rc<[TreeAction]>,
    parent: Option<usize>,
    level: usize,
    position: usize,
    size: usize,
    /// Whether the children are visible. An item without children has none.
    expanded: Option<bool>,
    disabled: bool,
    muted: bool,
    link: bool,
}

fn has_links(items: &[TreeItem]) -> bool {
    items
        .iter()
        .any(|item| item.link || has_links(&item.children))
}

fn visible_rows(items: &[TreeItem], expanded: &[SharedString]) -> Vec<TreeRow> {
    fn add(
        items: &[TreeItem],
        parent: Option<usize>,
        level: usize,
        expanded: &std::collections::HashSet<&SharedString>,
        rows: &mut Vec<TreeRow>,
    ) {
        for (position, item) in items.iter().enumerate() {
            let open = (!item.children.is_empty()).then(|| expanded.contains(&item.id));
            rows.push(TreeRow {
                id: item.id.clone(),
                label: item.label.clone(),
                icon: item.icon.clone(),
                actions: item.actions.clone(),
                parent,
                level,
                position,
                size: items.len(),
                expanded: open,
                disabled: item.disabled,
                muted: item.muted,
                link: item.link,
            });
            if open == Some(true) {
                add(
                    &item.children,
                    Some(rows.len() - 1),
                    level + 1,
                    expanded,
                    rows,
                );
            }
        }
    }
    let mut rows = Vec::new();
    add(items, None, 0, &expanded.iter().collect(), &mut rows);
    rows
}

/// The input for a new name.
struct Rename {
    id: SharedString,
    input: Entity<InputState>,
    _events: Subscription,
}

struct TreeState {
    memory: RowsMemory,
    focus: FocusHandle,
    rename: Option<Rename>,
    drop: Option<TreeMove>,
    /// The closed item below the dragged items. It opens after a moment.
    hovered: Option<SharedString>,
    /// The selection that the tree has shown.
    shown: Vec<SharedString>,
    /// The bottom left corner of the row with the focus.
    menu_place: Point<Pixels>,
    /// The handlers of the last frame.
    actions: Weak<Actions>,
}

impl TreeState {
    /// Shows the input for the name of an item, or removes it.
    fn set_renaming(
        &mut self,
        row: Option<(&SharedString, &SharedString)>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        if self.rename.as_ref().map(|rename| &rename.id) == row.map(|(id, _)| id) {
            return;
        }
        self.rename = row.map(|(id, label)| {
            let input = cx.new(|cx| {
                let mut input = InputState::new(window, cx);
                input.set_value(label.clone(), window, cx);
                input
            });
            let events = cx.subscribe_in(&input, window, |state, _, event, window, cx| {
                // The input keeps the focus while another window is active.
                let done = matches!(event, InputEvent::PressEnter { .. })
                    || (matches!(event, InputEvent::Blur) && window.is_window_active());
                if done && let Some(actions) = state.actions.upgrade() {
                    window.defer(cx, move |window, cx| {
                        actions.finish_rename(true, window, cx);
                    });
                }
            });
            let focus = input.focus_handle(cx);
            window.defer(cx, move |window, cx| {
                focus.focus(window, cx);
                window.on_next_frame(move |window, cx| {
                    focus.dispatch_action(&SelectAll, window, cx);
                });
            });
            Rename {
                id: id.clone(),
                input,
                _events: events,
            }
        });
    }
}

/// The items that the person drags.
#[derive(Clone)]
struct DraggedItems {
    tree: ElementId,
    ids: Vec<SharedString>,
    label: SharedString,
}

impl Render for DraggedItems {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        drag_preview(self.label.clone(), window, cx)
    }
}

/// The box at the pointer while a person drags something.
pub(crate) fn drag_preview(
    label: SharedString,
    window: &Window,
    cx: &App,
) -> impl IntoElement + use<> {
    let theme = Theme::current(window, cx);
    div()
        .px(length(theme.metrics.space_2))
        .py(length(theme.metrics.space_1))
        .border_1()
        .border_color(color(theme.palette.border))
        .rounded(length(theme.metrics.radius_sm))
        .bg(color(theme.palette.surface_raised))
        .text_color(color(theme.palette.text))
        .child(label)
}

/// Everything that the events of a tree read and change.
struct Actions {
    items: Rc<[TreeItem]>,
    rows: Vec<TreeRow>,
    keys: Vec<Row>,
    value: Vec<SharedString>,
    expanded: Vec<SharedString>,
    links: bool,
    multiple: bool,
    typeahead: bool,
    rename_label: SharedString,
    area: Entity<RowsArea>,
    state: Entity<TreeState>,
    set_value: ValuesHandler,
    set_expanded: ValuesHandler,
    set_renaming: RenamingHandler,
    on_open: Option<ValueHandler>,
    on_rename: Option<RenameHandler>,
    on_move: Option<MoveHandler>,
    can_move: Option<MoveFilter>,
    on_item_context_menu: Option<MenuHandler>,
}

impl Actions {
    fn focus(&self, index: usize, window: &mut Window, cx: &mut App) {
        let id = self.rows[index].id.clone();
        self.state.update(cx, |state, cx| {
            state.memory.focused = Some(id);
            state.focus.focus(window, cx);
            cx.notify();
        });
        self.area.read(cx).reveal(index);
    }

    fn select(&self, index: usize, how: Selecting, window: &mut Window, cx: &mut App) {
        let value = self.state.update(cx, |state, _| {
            state
                .memory
                .select(&self.keys, &self.value, index, self.multiple, how)
        });
        if let Some(value) = value {
            (self.set_value)(&value, window, cx);
        }
    }

    fn toggle(&self, index: usize, window: &mut Window, cx: &mut App) {
        let row = &self.rows[index];
        let Some(open) = row.expanded else { return };
        let mut expanded = self.expanded.clone();
        if open {
            expanded.retain(|id| *id != row.id);
            // The focus must not stay in a row that disappears.
            self.state.update(cx, |state, _| {
                if let Some(focused) = &state.memory.focused
                    && find_path(&self.items, focused)
                        .iter()
                        .any(|item| item.id == row.id)
                {
                    state.memory.focused = Some(row.id.clone());
                }
            });
        } else {
            expanded.push(row.id.clone());
        }
        (self.set_expanded)(&expanded, window, cx);
    }

    /// The default action: show the page, report the item, or open and close it.
    fn open(&self, index: usize, window: &mut Window, cx: &mut App) {
        let row = &self.rows[index];
        if row.disabled {
            return;
        }
        if row.link {
            if !self.value.contains(&row.id) {
                (self.set_value)(std::slice::from_ref(&row.id), window, cx);
            }
        } else if let Some(on_open) = &self.on_open {
            on_open(&row.id, window, cx);
        } else {
            self.toggle(index, window, cx);
        }
    }

    fn click(&self, index: usize, event: &ClickEvent, window: &mut Window, cx: &mut App) {
        let row = &self.rows[index];
        if event.click_count() == 2 {
            if self.keys[index].selectable {
                if self.on_rename.is_some() {
                    (self.set_renaming)(Some(&row.id), window, cx);
                } else {
                    self.open(index, window, cx);
                }
            }
            return;
        }
        self.focus(index, window, cx);
        if row.disabled {
            return;
        }
        if self.keys[index].selectable {
            let modifiers = event.modifiers();
            let how = Selecting {
                toggle: modifiers.secondary(cx),
                extend: modifiers.shift,
            };
            self.select(index, how, window, cx);
        } else {
            self.open(index, window, cx);
        }
    }

    fn context_menu(&self, index: usize, at: Point<Pixels>, window: &mut Window, cx: &mut App) {
        self.focus(index, window, cx);
        let row = &self.rows[index];
        if self.keys[index].selectable && !self.value.contains(&row.id) {
            self.select(index, Selecting::default(), window, cx);
        }
        if let Some(on_item_context_menu) = &self.on_item_context_menu {
            on_item_context_menu(&row.id, at, window, cx);
        }
    }

    /// The items that move with a row: the selection if the row is a part of it.
    fn moved(&self, id: &SharedString) -> Vec<SharedString> {
        if self.value.contains(id) {
            collect_ids(&self.items, &self.value)
        } else {
            vec![id.clone()]
        }
    }

    fn is_allowed(&self, change: &TreeMove) -> bool {
        let path = find_path(&self.items, &change.target);
        let Some(target) = path.last() else {
            return false;
        };
        !change.ids.is_empty()
            && !path.iter().any(|item| change.ids.contains(&item.id))
            && !(change.place == TreePlace::Inside && target.disabled)
            && self.can_move.as_ref().is_none_or(|allowed| allowed(change))
    }

    fn move_items(&self, change: &TreeMove, window: &mut Window, cx: &mut App) {
        if let Some(on_move) = &self.on_move {
            on_move(change, window, cx);
        }
        // The moved items stay visible.
        if change.place == TreePlace::Inside && !self.expanded.contains(&change.target) {
            let mut expanded = self.expanded.clone();
            expanded.push(change.target.clone());
            (self.set_expanded)(&expanded, window, cx);
        }
    }

    /// The first allowed place at the height of the pointer, from 0 to 1 in the row.
    fn find_drop(&self, ids: &[SharedString], index: usize, share: f32) -> Option<TreeMove> {
        let row = &self.rows[index];
        let nearest = if share < 0.5 {
            TreePlace::Before
        } else if row.expanded == Some(true) {
            // Below an open item is its first child and not the next item.
            TreePlace::Inside
        } else {
            TreePlace::After
        };
        let places = if (0.3..=0.7).contains(&share) {
            [TreePlace::Inside, nearest]
        } else {
            [nearest, TreePlace::Inside]
        };
        places
            .into_iter()
            .map(|place| TreeMove {
                ids: ids.to_vec(),
                target: row.id.clone(),
                place,
            })
            .find(|change| self.is_allowed(change))
    }

    /// Shows the place for the dragged items, and opens a closed item after a moment.
    fn drag_over(
        self: &Rc<Self>,
        index: usize,
        event: &DragMoveEvent<DraggedItems>,
        window: &mut Window,
        cx: &mut App,
    ) {
        let position = event.event.position;
        if !event.bounds.contains(&position) {
            return;
        }
        let share = (position.y - event.bounds.top()) / event.bounds.size.height;
        let ids = event.drag(cx).ids.clone();
        let drop = self.find_drop(&ids, index, share);
        let closed = drop
            .as_ref()
            .filter(|drop| drop.place == TreePlace::Inside)
            .filter(|_| self.rows[index].expanded == Some(false))
            .map(|drop| drop.target.clone());
        let opens = self.state.update(cx, |state, cx| {
            if state.drop != drop {
                state.drop = drop;
                cx.notify();
            }
            let opens = closed.is_some() && state.hovered != closed;
            state.hovered.clone_from(&closed);
            opens
        });
        if let Some(closed) = closed.filter(|_| opens) {
            let actions = self.clone();
            window
                .spawn(cx, async move |cx| {
                    cx.background_executor()
                        .timer(Duration::from_millis(700))
                        .await;
                    cx.update(|window, cx| {
                        let still = actions.state.read(cx).hovered.as_ref() == Some(&closed);
                        if still && cx.has_active_drag() {
                            let mut expanded = actions.expanded.clone();
                            expanded.push(closed);
                            (actions.set_expanded)(&expanded, window, cx);
                        }
                    })
                    .ok();
                })
                .detach();
        }
    }

    fn key(self: &Rc<Self>, event: &KeyDownEvent, window: &mut Window, cx: &mut App) {
        let key = &event.keystroke;
        let Some(index) = self.state.read(cx).memory.current(&self.keys, &self.value) else {
            return;
        };
        let row = &self.rows[index];
        if key.modifiers.alt {
            let direction = match key.key.as_str() {
                "up" => TreeDirection::Up,
                "down" => TreeDirection::Down,
                "right" => TreeDirection::In,
                "left" => TreeDirection::Out,
                _ => return,
            };
            if self.on_move.is_none() || row.disabled {
                return;
            }
            cx.stop_propagation();
            // The step starts at the row with the focus.
            let mut ids = self.moved(&row.id);
            ids.retain(|id| *id != row.id);
            ids.push(row.id.clone());
            if let Some(change) = find_tree_move(&self.items, &ids, direction)
                .filter(|change| self.is_allowed(change))
            {
                self.focus(index, window, cx);
                self.move_items(&change, window, cx);
            }
            return;
        }
        let menu = key.key == "menu" || (key.key == "f10" && key.modifiers.shift);
        if menu && self.on_item_context_menu.is_some() {
            cx.stop_propagation();
            let place = self.state.read(cx).menu_place;
            return self.context_menu(index, place, window, cx);
        }
        let all = key.key_char.as_deref() == Some("*") || key.key == "*";
        if !key.modifiers.modified() || all {
            match key.key.as_str() {
                "right" => match row.expanded {
                    Some(false) => self.toggle(index, window, cx),
                    Some(true) => self.go(index + 1, window, cx),
                    None => {}
                },
                "left" => match (row.expanded, row.parent) {
                    (Some(true), _) => self.toggle(index, window, cx),
                    (_, Some(parent)) => self.go(parent, window, cx),
                    _ => {}
                },
                "enter" => self.open(index, window, cx),
                "f2" if self.on_rename.is_some() && !row.disabled => {
                    (self.set_renaming)(Some(&row.id), window, cx);
                }
                _ if all => {
                    let closed = self
                        .rows
                        .iter()
                        .filter(|other| other.parent == row.parent && other.expanded == Some(false))
                        .map(|row| row.id.clone());
                    let expanded: Vec<_> = self.expanded.iter().cloned().chain(closed).collect();
                    if expanded.len() > self.expanded.len() {
                        (self.set_expanded)(&expanded, window, cx);
                    }
                }
                _ => return self.row_key(event, window, cx),
            }
            cx.stop_propagation();
            return;
        }
        self.row_key(event, window, cx);
    }

    /// Moves to a row as with the up and down keys.
    fn go(&self, index: usize, window: &mut Window, cx: &mut App) {
        self.focus(index, window, cx);
        self.select(index, Selecting::default(), window, cx);
    }

    fn row_key(&self, event: &KeyDownEvent, window: &mut Window, cx: &mut App) {
        let (used, value) = self.state.update(cx, |state, cx| {
            cx.notify();
            state.memory.key(
                &self.keys,
                &self.value,
                &event.keystroke,
                self.multiple,
                self.typeahead,
            )
        });
        if !used {
            return;
        }
        cx.stop_propagation();
        let current = self.state.read(cx).memory.current(&self.keys, &self.value);
        if let Some(current) = current {
            self.area.read(cx).reveal(current);
        }
        if let Some(value) = value {
            (self.set_value)(&value, window, cx);
        }
    }

    /// Ends the input for a new name, and reports the name.
    fn finish_rename(&self, keep: bool, window: &mut Window, cx: &mut App) {
        let Some(rename) = self.state.update(cx, |state, _| state.rename.take()) else {
            return;
        };
        if rename.input.focus_handle(cx).is_focused(window) {
            self.state.read(cx).focus.clone().focus(window, cx);
        }
        (self.set_renaming)(None, window, cx);
        let label = rename.input.read(cx).value().trim().to_string();
        let known = self
            .rows
            .iter()
            .any(|row| row.id == rename.id && row.label == label);
        if keep
            && !label.is_empty()
            && !known
            && let Some(on_rename) = &self.on_rename
        {
            on_rename(&rename.id, &label, window, cx);
        }
    }
}

impl Actions {
    fn row(
        self: &Rc<Self>,
        tree: &ElementId,
        index: usize,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let row = &self.rows[index];
        let state = self.state.read(cx);
        let selected = self.value.contains(&row.id);
        let active = state.memory.current(&self.keys, &self.value) == Some(index);
        let ring = active && focus_visible(&state.focus, window);
        let inside = active && state.focus.contains_focused(window, cx);
        let focused = active && state.focus.is_focused(window);
        let drop = state
            .drop
            .as_ref()
            .filter(|drop| drop.target == row.id && cx.has_active_drag())
            .map(|drop| drop.place);
        let rename = state
            .rename
            .as_ref()
            .filter(|rename| rename.id == row.id)
            .map(|rename| rename.input.clone());

        let id = option_id(tree, &row.id);
        let group = SharedString::from(format!("{id}"));
        let indent = row.level as f32 * metrics.icon_5;
        let toggle = metrics.space_1 + metrics.icon_5;
        let opacity = if row.disabled { 0.55 } else { 1. };
        let muted = row.muted && !selected;
        let text = color(if selected {
            palette.accent
        } else if row.muted {
            palette.text_subtle
        } else {
            palette.text
        });
        let hover = color(palette.text_muted);
        let (is_link, disabled, expanded) = (row.link, row.disabled, row.expanded);
        let selectable = !self.links;

        let name = match rename {
            Some(input) => div()
                .flex_1()
                .min_w_0()
                .child(self.rename_input(&input, &theme, window, cx))
                .into_any_element(),
            None => div()
                .flex_1()
                .min_w_0()
                .truncate()
                .opacity(opacity)
                .child(row.label.clone())
                .into_any_element(),
        };
        let buttons: Vec<AnyElement> = row
            .actions
            .iter()
            .enumerate()
            .map(|(position, action)| {
                self.action_button(&id, position, action, inside, &group, window, cx)
            })
            .collect();
        let menu = self.on_item_context_menu.is_some();
        let edges = (active && menu).then(|| self.state.clone());

        div()
            .id(id.clone())
            .test_support()
            .group(group)
            .role(Role::TreeItem)
            .aria_label(row.label.clone())
            .aria_level(row.level + 1)
            .aria_position_in_set(row.position)
            .aria_size_of_set(row.size)
            .when_some(expanded, |this, open| this.aria_expanded(open))
            .when(selectable, |this| this.aria_selected(selected))
            .when(is_link && selected, |this| {
                this.a11y_synthetic_children(|node| {
                    node.parent_node()
                        .set_aria_current(gpui::accesskit::AriaCurrent::Page);
                })
            })
            .when(focused, |this| this.aria_active_descendant())
            .relative()
            .flex()
            .flex_none()
            .items_center()
            .w_full()
            .min_h(length(metrics.row_height_md))
            .gap(length(metrics.space_2))
            .pl(length(indent + toggle))
            .pr(length(metrics.space_1))
            .rounded(length(metrics.radius_sm))
            .text_color(text)
            .when(selected, |this| {
                this.bg(color(palette.accent_soft))
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            })
            .when(!selected, |this| {
                this.hover(|style| {
                    let style = style.bg(color(palette.surface_muted));
                    if muted {
                        style.text_color(hover)
                    } else {
                        style
                    }
                })
            })
            .cursor(if disabled {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::PointingHand
            })
            .on_click({
                let actions = self.clone();
                move |event, window, cx| actions.click(index, event, window, cx)
            })
            .when(menu, |this| {
                let actions = self.clone();
                this.on_mouse_down(MouseButton::Right, move |event, window, cx| {
                    cx.stop_propagation();
                    actions.context_menu(index, event.position, window, cx);
                })
            })
            .when_some(edges, |this, state| {
                this.on_prepaint(move |bounds, _, cx| {
                    state.update(cx, |state, _| state.menu_place = bounds.bottom_left());
                })
            })
            .when(self.on_move.is_some(), |this| {
                let actions = self.clone();
                let ids = self.moved(&row.id);
                let label = if ids.len() > 1 {
                    format!("{} + {}", row.label, ids.len() - 1).into()
                } else {
                    row.label.clone()
                };
                let dragged = DraggedItems {
                    tree: tree.clone(),
                    ids,
                    label,
                };
                let tree = tree.clone();
                this.on_drag_move(move |event: &DragMoveEvent<DraggedItems>, window, cx| {
                    if event.drag(cx).tree == tree {
                        actions.drag_over(index, event, window, cx);
                    }
                })
                .when(!disabled && self.state.read(cx).rename.is_none(), |this| {
                    this.on_drag(dragged, |dragged, _, _, cx| cx.new(|_| dragged.clone()))
                })
            })
            .when_some(expanded, |this, open| {
                let actions = self.clone();
                this.child(
                    div()
                        .id("toggle")
                        .absolute()
                        .left(length(indent))
                        .top_0()
                        .bottom_0()
                        .w(length(toggle.max(24.)))
                        .pl(length((toggle - metrics.icon_4) / 2.))
                        .flex()
                        .items_center()
                        .text_color(color(palette.text_muted))
                        .on_click(move |_, window, cx| {
                            cx.stop_propagation();
                            actions.toggle(index, window, cx);
                        })
                        .child(
                            Icon::new(if open {
                                icons::TREE_OPEN
                            } else {
                                icons::TREE_CLOSED
                            })
                            .size(metrics.icon_4),
                        ),
                )
            })
            .children(row.icon.as_ref().map(|icon| {
                div()
                    .flex_none()
                    .opacity(opacity)
                    .child(Icon::new(icon).size(metrics.icon_4))
            }))
            .child(name)
            .children((!buttons.is_empty()).then(|| div().flex().flex_none().children(buttons)))
            // The marks are above the row and take no space.
            .when(ring || drop == Some(TreePlace::Inside), |this| {
                this.child(
                    div()
                        .absolute()
                        .inset_0()
                        .border(px(if ring { metrics.focus_width } else { 2. }))
                        .border_color(color(palette.focus))
                        .rounded(length(metrics.radius_sm)),
                )
            })
            .when_some(
                drop.filter(|drop| *drop != TreePlace::Inside),
                |this, drop| {
                    this.child(
                        div()
                            .absolute()
                            .left(length(indent))
                            .right_0()
                            .h(px(2.))
                            .bg(color(palette.focus))
                            .map(|this| {
                                if drop == TreePlace::Before {
                                    this.top_0()
                                } else {
                                    this.bottom_0()
                                }
                            }),
                    )
                },
            )
            .a11y_disabled(disabled)
            .into_any_element()
    }

    fn rename_input(
        self: &Rc<Self>,
        input: &Entity<InputState>,
        theme: &Theme,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let (palette, metrics) = (theme.palette, theme.metrics);
        let name = self.rename_label.clone();
        input.update(cx, |input, cx| {
            input.set_editor_style(editor_style(theme));
            input.set_accessibility(
                InputAccessibility::new(Some(Role::TextInput)).with_label(Some(name)),
            );
            cx.notify();
        });
        let focused = input.focus_handle(cx).is_focused(window);
        let actions = self.clone();
        div()
            .id("rename")
            // A click in the input does not select the row.
            .on_click(|_, _, cx| cx.stop_propagation())
            .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation())
            .capture_action(move |_: &Escape, window, cx| {
                cx.stop_propagation();
                actions.finish_rename(false, window, cx);
            })
            .child(
                InputBase::new(("rename", input.entity_id()))
                    .semantic_owner(input.entity_id())
                    .flex()
                    .items_center()
                    .w_full()
                    .h(length(metrics.row_height_md - 4.))
                    .px(length(metrics.space_1))
                    .border(px(if focused { 2. } else { 1. }))
                    .border_color(color(if focused {
                        palette.focus
                    } else {
                        palette.border_strong
                    }))
                    .rounded(length(metrics.radius_xs))
                    .bg(color(palette.surface_raised))
                    .text_color(color(palette.text))
                    .font_weight(FontWeight::NORMAL)
                    .cursor(CursorStyle::IBeam)
                    .child(input.clone()),
            )
            .into_any_element()
    }

    #[expect(clippy::too_many_arguments, reason = "it is a part of the row")]
    fn action_button(
        &self,
        row: &ElementId,
        position: usize,
        action: &TreeAction,
        inside: bool,
        group: &SharedString,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let id: ElementId = (row.clone(), format!("action-{position}")).into();
        let focus = window
            .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let focused = focus_visible(&focus, window);
        let on_select = action.on_select.clone();
        let strong = color(palette.text_strong);
        let button = base::Button::new(id.clone())
            .track_focus(&focus)
            // Tab reaches the buttons of the row with the focus.
            .tab_stop(inside)
            .accessibility_label(action.label.clone())
            .flex()
            .items_center()
            .justify_center()
            .size(length(metrics.control_height_xs))
            .rounded(length(metrics.radius_sm))
            .text_color(color(palette.text_muted))
            .hover(move |style| style.text_color(strong))
            .cursor_pointer()
            .on_click(move |_, window, cx| {
                cx.stop_propagation();
                on_select(window, cx);
            })
            .child(Icon::new(&action.icon).size(metrics.icon_4));
        let button = tooltip(
            &id,
            focus_ring(button, focused, length(metrics.radius_sm), &theme),
            TooltipText {
                text: action.label.clone(),
                shortcut: None,
                side: Side::Top,
                delay: None,
            },
            focused,
            window,
            cx,
        );
        div()
            .when(!action.active && !inside, |this| {
                this.opacity(0.)
                    .group_hover(group.clone(), |style| style.opacity(1.))
            })
            .child(button)
            .into_any_element()
    }
}

impl RenderOnce for Tree {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let id = self.id;
        let items = self.items;
        let (current, set) = value(&id, self.value, || self.default_value, window, cx);
        let (expanded, set_expanded) = value(
            &(id.clone(), "expanded").into(),
            self.expanded,
            || expand_parents(&items, &current, &self.default_expanded),
            window,
            cx,
        );
        let (renaming, set_renaming) = value(
            &(id.clone(), "renaming").into(),
            self.renaming,
            || None,
            window,
            cx,
        );
        let links = has_links(&items);
        let rows = visible_rows(&items, &expanded);
        let state = window.use_keyed_state((id.clone(), "tree"), cx, |_, cx| TreeState {
            memory: RowsMemory::default(),
            focus: cx.focus_handle(),
            rename: None,
            drop: None,
            hovered: None,
            shown: current.clone(),
            menu_place: Point::default(),
            actions: Weak::new(),
        });
        let area = RowsArea::state(&id, window, cx);
        let actions = Rc::new(Actions {
            keys: rows
                .iter()
                .map(|row| Row {
                    id: row.id.clone(),
                    label: row.label.clone(),
                    selectable: !links && !row.disabled,
                })
                .collect(),
            rows,
            value: current,
            expanded,
            links,
            multiple: self.multiple,
            typeahead: self.typeahead,
            rename_label: self.rename_label,
            area,
            state: state.clone(),
            set_value: {
                let on_value_change = self.on_value_change;
                Rc::new(move |value, window, cx| {
                    set(value.to_vec(), cx);
                    if let Some(on_value_change) = &on_value_change {
                        on_value_change(value, window, cx);
                    }
                })
            },
            set_expanded: {
                let on_expanded_change = self.on_expanded_change;
                Rc::new(move |value, window, cx| {
                    set_expanded(value.to_vec(), cx);
                    if let Some(on_expanded_change) = &on_expanded_change {
                        on_expanded_change(value, window, cx);
                    }
                })
            },
            set_renaming: {
                let on_renaming_change = self.on_renaming_change;
                Rc::new(move |id, window, cx| {
                    set_renaming(id.cloned(), cx);
                    if let Some(on_renaming_change) = &on_renaming_change {
                        on_renaming_change(id, window, cx);
                    }
                })
            },
            items,
            on_open: self.on_open,
            on_rename: self.on_rename,
            on_move: self.on_move,
            can_move: self.can_move,
            on_item_context_menu: self.on_item_context_menu,
        });
        let count = actions.rows.len();
        let hidden = state.update(cx, |state, cx| {
            state.actions = Rc::downgrade(&actions);
            let row = renaming
                .as_ref()
                .and_then(|id| actions.rows.iter().find(|row| row.id == *id));
            state.set_renaming(row.map(|row| (&row.id, &row.label)), window, cx);
            // Shows an item that the application has selected.
            let changed = state.shown != actions.value;
            state.shown.clone_from(&actions.value);
            actions.value.last().filter(|_| changed).cloned()
        });
        if let Some(id) = hidden {
            match actions.rows.iter().position(|row| row.id == id) {
                Some(index) => actions.area.read(cx).reveal(index),
                None => {
                    let actions = actions.clone();
                    window.defer(cx, move |window, cx| {
                        let expanded = expand_parents(&actions.items, &[id], &actions.expanded);
                        if expanded.len() > actions.expanded.len() {
                            (actions.set_expanded)(&expanded, window, cx);
                        }
                    });
                }
            }
        }

        let render: RenderRow = {
            let (actions, id) = (actions.clone(), id.clone());
            Rc::new(move |index, window, cx| actions.row(&id, index, window, cx))
        };
        let lazy = is_lazy(count, self.max_height);
        let rows = rows_area(&id, count, self.max_height, render, window, cx);
        let focus = state.read(cx).focus.clone();
        let multiple = self.multiple;
        div()
            .id(id.clone())
            .role(Role::Tree)
            .aria_label(self.label)
            .when(multiple, |this| {
                this.a11y_synthetic_children(|node| node.parent_node().set_multiselectable())
            })
            .track_focus(&focus.clone().tab_stop(true))
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .when_some(self.max_height, |this, height| {
                if lazy {
                    this.h(height)
                } else {
                    this.max_h(height)
                }
            })
            .line_height(relative(theme.metrics.line_height_normal))
            .on_key_down({
                let actions = actions.clone();
                move |event, window, cx| {
                    // The buttons in a row have their own keys.
                    if focus.is_focused(window) {
                        actions.key(event, window, cx);
                    }
                }
            })
            .when(actions.on_move.is_some(), |this| {
                let actions = actions.clone();
                this.on_drag_move({
                    let actions = actions.clone();
                    move |event: &DragMoveEvent<DraggedItems>, _, cx| {
                        // The pointer has left the tree.
                        if !event.bounds.contains(&event.event.position) {
                            actions.state.update(cx, |state, cx| {
                                state.hovered = None;
                                if state.drop.take().is_some() {
                                    cx.notify();
                                }
                            });
                        }
                    }
                })
                .on_drop(move |dragged: &DraggedItems, window, cx| {
                    let drop = actions.state.update(cx, |state, _| {
                        state.hovered = None;
                        state.drop.take()
                    });
                    if let Some(drop) = drop.filter(|drop| drop.ids == dragged.ids) {
                        actions.move_items(&drop, window, cx);
                    }
                })
            })
            .child(rows)
    }
}
