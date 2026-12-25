use std::{cell::RefCell, rc::Rc};

use gpui::{
    AnyElement, App, AppContext as _, Bounds, ClickEvent, Context, DragMoveEvent, ElementId,
    Entity, FocusHandle, FontWeight, InteractiveElement as _, IntoElement, KeyDownEvent,
    ParentElement as _, Pixels, Point, Render, RenderOnce, Role, ScrollHandle, SharedString,
    StatefulInteractiveElement as _, Styled as _, UnderlineStyle, Window, canvas, div,
    prelude::FluentBuilder as _, px, relative,
};

use crate::{
    Button, ButtonVariant, DropdownMenu, Heading, HeadingSize, Icon, MenuItem,
    components::{
        copy::announcement,
        cover_link::CoverLink,
        layout::with_width,
        link_item::{Follow, follow},
        text_flow::line,
        tree::drag_preview,
    },
    icons,
    theme::{Theme, color, length, shadow, tabular_numbers},
    tokens::{FONT_WEIGHT_MEDIUM, SHADOW_XS_DARK, SHADOW_XS_LIGHT},
};

/// The columns are next to each other from this width.
const WIDE: f32 = 640.;
const MIN_COLUMN: f32 = 208.;
/// The width of a card before a column shows several in a row.
const MIN_CARD: f32 = 320.;

/// A card of a [`Board`].
#[derive(Clone)]
pub struct BoardItem {
    pub id: SharedString,
    pub label: SharedString,
    href: Option<SharedString>,
    on_click: Option<Follow>,
}

impl BoardItem {
    /// The label names the card for screen readers.
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            href: None,
            on_click: None,
        }
    }

    /// Shows the label as a link that covers the card.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    /// Shows the label as a link that covers the card, for a page in the application.
    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }
}

/// A column of a [`Board`].
#[derive(Clone)]
pub struct BoardColumn {
    pub id: SharedString,
    pub label: SharedString,
    pub items: Vec<BoardItem>,
}

impl BoardColumn {
    pub fn new(
        id: impl Into<SharedString>,
        label: impl Into<SharedString>,
        items: impl IntoIterator<Item = BoardItem>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            items: items.into_iter().collect(),
        }
    }
}

/// The new place of a card.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct BoardMove {
    pub id: SharedString,
    pub column: SharedString,
    /// The card after it. None is the end of the column.
    pub before: Option<SharedString>,
}

/// The columns after a move.
pub fn move_board_items(columns: &[BoardColumn], change: &BoardMove) -> Vec<BoardColumn> {
    let mut columns = columns.to_vec();
    if !columns.iter().any(|column| column.id == change.column) {
        return columns;
    }
    let Some(place) = find(&columns, &change.id) else {
        return columns;
    };
    if change.before.as_ref() == Some(&change.id) {
        return columns;
    }
    let item = columns[place.0].items.remove(place.1);
    for column in &mut columns {
        if column.id == change.column {
            let index = column
                .items
                .iter()
                .position(|item| Some(&item.id) == change.before.as_ref())
                .unwrap_or(column.items.len());
            column.items.insert(index, item);
            break;
        }
    }
    columns
}

/// The column and the index of a card.
fn find(columns: &[BoardColumn], id: &SharedString) -> Option<(usize, usize)> {
    columns.iter().enumerate().find_map(|(index, column)| {
        let item = column.items.iter().position(|item| item.id == *id)?;
        Some((index, item))
    })
}

type Name = Rc<dyn Fn(&SharedString) -> SharedString>;
type Moved = Rc<dyn Fn(&SharedString, &SharedString, usize, usize) -> SharedString>;

/// The texts of a [`Board`].
#[derive(Clone)]
pub struct BoardLabels {
    /// The name of the button of a card. Gets the label of the card.
    pub move_item: Name,
    pub up: SharedString,
    pub down: SharedString,
    /// Gets the label of a column.
    pub to: Name,
    /// What screen readers say after a move. Gets the card, the column, the place, and the number of cards.
    pub moved: Moved,
}

impl Default for BoardLabels {
    fn default() -> Self {
        Self {
            move_item: Rc::new(|label| format!("Move {label}").into()),
            up: "Up".into(),
            down: "Down".into(),
            to: Rc::new(|column| format!("To {column}").into()),
            moved: Rc::new(|label, column, position, count| {
                format!("{label}: {column}, {position} of {count}").into()
            }),
        }
    }
}

type RenderItem = Rc<dyn Fn(&BoardItem, &mut Window, &mut App) -> AnyElement>;
type MoveHandler = Rc<dyn Fn(&BoardMove, &mut Window, &mut App)>;

/// Columns with cards that a person moves.
#[derive(IntoElement)]
pub struct Board {
    id: ElementId,
    columns: Vec<BoardColumn>,
    item: Option<RenderItem>,
    empty: Option<SharedString>,
    heading_level: usize,
    labels: BoardLabels,
    on_move: Option<MoveHandler>,
}

impl Board {
    pub fn new(id: impl Into<ElementId>, columns: impl IntoIterator<Item = BoardColumn>) -> Self {
        Self {
            id: id.into(),
            columns: columns.into_iter().collect(),
            item: None,
            empty: None,
            heading_level: 2,
            labels: BoardLabels::default(),
            on_move: None,
        }
    }

    /// The content of a card. Without it, a card shows its label.
    pub fn item<E: IntoElement>(
        mut self,
        item: impl Fn(&BoardItem, &mut Window, &mut App) -> E + 'static,
    ) -> Self {
        self.item = Some(Rc::new(move |value, window, cx| {
            item(value, window, cx).into_any_element()
        }));
        self
    }

    /// The text of a column without cards.
    pub fn empty(mut self, empty: impl Into<SharedString>) -> Self {
        self.empty = Some(empty.into());
        self
    }

    /// The level of the column titles for screen readers. The default is 2.
    pub fn heading_level(mut self, level: usize) -> Self {
        self.heading_level = level;
        self
    }

    pub fn labels(mut self, labels: BoardLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Without it, the cards stay in their places. [`move_board_items`] gives the new columns.
    pub fn on_move(
        mut self,
        handler: impl Fn(&BoardMove, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_move = Some(Rc::new(handler));
        self
    }
}

#[derive(Clone)]
struct DraggedCard {
    board: ElementId,
    id: SharedString,
    label: SharedString,
}

impl Render for DraggedCard {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        drag_preview(self.label.clone(), window, cx)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Edge {
    Top,
    Bottom,
    Left,
    Right,
}

/// The place where a dragged card would go.
#[derive(Clone, Debug, PartialEq)]
struct Drop {
    change: BoardMove,
    /// The card and its side that shows the line. An empty column has none.
    edge: Option<(SharedString, Edge)>,
}

#[derive(Default)]
struct Memory {
    dragged: Option<SharedString>,
    drop: Option<Drop>,
    /// A card and its place before the move.
    moved: Option<(SharedString, (usize, usize))>,
    message: Option<SharedString>,
}

/// Where the columns and their cards are.
#[derive(Default)]
struct Places {
    columns: Vec<Bounds<Pixels>>,
    cards: Vec<Vec<Bounds<Pixels>>>,
}

/// The place at the pointer: the index of the next card, and the card with the line. A wide column has several cards in
/// a row.
fn drop_index(cards: &[Bounds<Pixels>], at: Point<Pixels>) -> (usize, Option<(usize, Edge)>) {
    let mut before = cards.len();
    let mut inline = false;
    for (position, card) in cards.iter().enumerate() {
        if at.y > card.bottom() {
            continue;
        }
        let shared = cards.iter().enumerate().any(|(other, bounds)| {
            other != position && bounds.top() < card.bottom() && bounds.bottom() > card.top()
        });
        let first_half = if shared {
            at.x < card.center().x
        } else {
            at.y < card.center().y
        };
        if at.y < card.top() || first_half {
            (before, inline) = (position, shared);
            break;
        }
        // Behind the last card of its row.
        let next = cards.get(position + 1);
        if shared && next.is_none_or(|next| next.top() >= card.bottom()) {
            (before, inline) = (position + 1, true);
            break;
        }
    }
    // At the end of a row, the line belongs to the card before it.
    let last = before == cards.len()
        || (inline && before > 0 && cards[before].top() >= cards[before - 1].bottom());
    let edge = match (last, inline) {
        (true, true) => Edge::Right,
        (true, false) => Edge::Bottom,
        (false, true) => Edge::Left,
        (false, false) => Edge::Top,
    };
    let card = if last {
        before.checked_sub(1)
    } else {
        Some(before)
    };
    (before, card.map(|card| (card, edge)))
}

/// Everything that the events of a board read and change.
struct Actions {
    id: ElementId,
    columns: Vec<BoardColumn>,
    on_move: MoveHandler,
    memory: Entity<Memory>,
    places: Rc<RefCell<Places>>,
    /// The button of each card.
    buttons: Vec<Vec<FocusHandle>>,
    scroll: ScrollHandle,
}

impl Actions {
    fn move_to(&self, change: &BoardMove, window: &mut Window, cx: &mut App) {
        let Some(place) = find(&self.columns, &change.id) else {
            return;
        };
        self.memory.update(cx, |memory, cx| {
            memory.moved = Some((change.id.clone(), place));
            cx.notify();
        });
        if let Some(column) = self
            .columns
            .iter()
            .position(|column| column.id == change.column)
        {
            self.scroll.scroll_to_item(column);
        }
        (self.on_move)(change, window, cx);
    }

    /// One place up or down in the column.
    fn step(&self, id: &SharedString, down: bool) -> Option<BoardMove> {
        let (column, index) = find(&self.columns, id)?;
        let column = &self.columns[column];
        let at = |index: usize| column.items.get(index).map(|item| item.id.clone());
        let before = if down {
            at(index + 1)?;
            at(index + 2)
        } else {
            at(index.checked_sub(1)?)
        };
        Some(BoardMove {
            id: id.clone(),
            column: column.id.clone(),
            before,
        })
    }

    /// To the start of a column.
    fn to_column(&self, id: &SharedString, column: Option<usize>) -> Option<BoardMove> {
        let column = self.columns.get(column?)?;
        Some(BoardMove {
            id: id.clone(),
            column: column.id.clone(),
            before: column.items.first().map(|item| item.id.clone()),
        })
    }

    fn key(&self, id: &SharedString, event: &KeyDownEvent, window: &mut Window, cx: &mut App) {
        let keys = &event.keystroke;
        let only_alt = keys.modifiers.alt && keys.modifiers.number_of_modifiers() == 1;
        // In a text field these keys move the cursor.
        let in_input = window
            .context_stack()
            .iter()
            .any(|context| context.contains("Input"));
        let Some((column, index)) = find(&self.columns, id).filter(|_| only_alt && !in_input)
        else {
            return;
        };
        let change = match keys.key.as_str() {
            "up" => self.step(id, false),
            "down" => self.step(id, true),
            "left" => self.to_column(id, column.checked_sub(1)),
            "right" => self.to_column(id, Some(column + 1)),
            _ => return,
        };
        cx.stop_propagation();
        window.prevent_default();
        if let Some(change) = change {
            // A control in the content is a new element after the move.
            let button = &self.buttons[column][index];
            if !button.is_focused(window) {
                window.focus(button, cx);
            }
            self.move_to(&change, window, cx);
        }
    }

    fn find_drop(&self, id: &SharedString, at: Point<Pixels>) -> Option<Drop> {
        let own = find(&self.columns, id)?;
        let places = self.places.borrow();
        let index = places
            .columns
            .iter()
            .position(|column| column.contains(&at))?;
        let column = self.columns.get(index)?;
        let (before, edge) = drop_index(places.cards.get(index)?, at);
        if index == own.0 && (before == own.1 || before == own.1 + 1) {
            return None;
        }
        let card = |index: usize| column.items.get(index).map(|item| item.id.clone());
        Some(Drop {
            change: BoardMove {
                id: id.clone(),
                column: column.id.clone(),
                before: card(before),
            },
            edge: edge.and_then(|(index, side)| Some((card(index)?, side))),
        })
    }

    fn drag_over(&self, event: &DragMoveEvent<DraggedCard>, cx: &mut App) {
        let dragged = event.drag(cx).clone();
        if dragged.board != self.id {
            return;
        }
        let drop = self.find_drop(&dragged.id, event.event.position);
        self.memory.update(cx, |memory, cx| {
            if memory.drop != drop || memory.dragged.as_ref() != Some(&dragged.id) {
                memory.drop = drop;
                memory.dragged = Some(dragged.id);
                cx.notify();
            }
        });
    }

    fn finish(&self, window: &mut Window, cx: &mut App) {
        let drop = self.memory.update(cx, |memory, cx| {
            memory.dragged = None;
            cx.notify();
            memory.drop.take()
        });
        if let Some(drop) = drop {
            self.move_to(&drop.change, window, cx);
        }
    }

    fn menu(
        self: &Rc<Self>,
        place: (usize, usize),
        labels: &BoardLabels,
        theme: &Theme,
        window: &mut Window,
        cx: &mut App,
    ) -> impl IntoElement + use<> {
        let (column, index) = place;
        let item = &self.columns[column].items[index];
        let id = ElementId::from((self.id.clone(), item.id.clone()));
        let focus = &self.buttons[column][index];
        let hovered = window.use_keyed_state((id.clone(), "hovered"), cx, |_, _| false);
        let text = if *hovered.read(cx) {
            theme.palette.text_strong
        } else {
            theme.palette.text_muted
        };
        let mut button = Button::new((id.clone(), "move"), (labels.move_item)(&item.label))
            .variant(ButtonVariant::Ghost)
            .start_icon(Icon::new(icons::GRIP).size(theme.metrics.icon_4));
        button.look.square = Some((theme.metrics.control_height_xs, theme.metrics.radius_sm));
        button.look.text = Some(color(text));
        button.look.hover = Some(color(theme.palette.surface_muted));
        button.look.focus = Some(focus.clone());
        let mut menu = DropdownMenu::new((id.clone(), "menu"), button);
        if index > 0 {
            menu = menu.item(MenuItem::new("up", labels.up.clone()).shortcut("alt+up"));
        }
        if index + 1 < self.columns[column].items.len() {
            menu = menu.item(MenuItem::new("down", labels.down.clone()).shortcut("alt+down"));
        }
        for (other, target) in self.columns.iter().enumerate() {
            if other != column {
                menu = menu.item(MenuItem::new(
                    format!("column:{}", target.id),
                    (labels.to)(&target.label),
                ));
            }
        }
        let (actions, item) = (self.clone(), item.id.clone());
        let menu = menu.on_select(move |target, window, cx| {
            let change = match target.as_ref() {
                "up" => actions.step(&item, false),
                "down" => actions.step(&item, true),
                target => {
                    let column = target
                        .strip_prefix("column:")
                        .and_then(|id| actions.columns.iter().position(|column| column.id == id));
                    actions.to_column(&item, column)
                }
            };
            if let Some(change) = change {
                actions.move_to(&change, window, cx);
            }
        });
        div()
            .id((id, "button"))
            .flex_none()
            // Above a link that covers the card.
            .occlude()
            .on_hover(move |over, _, cx| {
                hovered.update(cx, |hovered, cx| {
                    *hovered = *over;
                    cx.notify();
                });
            })
            .child(menu)
    }
}

impl RenderOnce for Board {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let memory =
            window.use_keyed_state((self.id.clone(), "memory"), cx, |_, _| Memory::default());
        let places = window
            .use_keyed_state((self.id.clone(), "places"), cx, |_, _| {
                Rc::<RefCell<Places>>::default()
            })
            .read(cx)
            .clone();
        let scroll = window
            .use_keyed_state((self.id.clone(), "scroll"), cx, |_, _| ScrollHandle::new())
            .read(cx)
            .clone();
        // The move is done when the application gave the card a new place.
        let message = memory.update(cx, |memory, _| {
            if let Some((id, before)) = memory.moved.clone()
                && let Some(place) = find(&self.columns, &id)
                && place != before
            {
                let column = &self.columns[place.0];
                let label = &column.items[place.1].label;
                memory.message = Some((self.labels.moved)(
                    label,
                    &column.label,
                    place.1 + 1,
                    column.items.len(),
                ));
                memory.moved = None;
            }
            memory.message.clone()
        });
        let buttons = self
            .columns
            .iter()
            .map(|column| {
                column
                    .items
                    .iter()
                    .map(|item| {
                        let id = ElementId::from((self.id.clone(), item.id.clone()));
                        window
                            .use_keyed_state((id, "move-focus"), cx, |_, cx| cx.focus_handle())
                            .read(cx)
                            .clone()
                    })
                    .collect()
            })
            .collect();
        let actions = self.on_move.map(|on_move| {
            Rc::new(Actions {
                id: self.id.clone(),
                columns: self.columns.clone(),
                on_move,
                memory: memory.clone(),
                places: places.clone(),
                buttons,
                scroll: scroll.clone(),
            })
        });
        let (dragged, drop) = {
            let memory = memory.read(cx);
            if cx.has_active_drag() {
                (memory.dragged.clone(), memory.drop.clone())
            } else {
                (None, None)
            }
        };

        let mut width = 0.;
        let root = with_width(&self.id, window, cx, |known| {
            width = known;
            div()
        });
        let wide = width >= WIDE;
        let count = self.columns.len() as f32;
        let column_width = if wide {
            ((width - metrics.space_4 * (count - 1.)) / count).max(MIN_COLUMN)
        } else {
            width
        };
        let inner = column_width - 2. * metrics.space_3;
        let in_row = ((inner + metrics.space_2) / (MIN_CARD + metrics.space_2)).floor();
        let in_row = (in_row as u16).max(1);

        let mut columns = Vec::new();
        for (column_index, column) in self.columns.iter().enumerate() {
            let mut cards = Vec::new();
            for (index, item) in column.items.iter().enumerate() {
                let content = self.item.as_ref().map(|content| content(item, window, cx));
                let edge = drop
                    .as_ref()
                    .and_then(|drop| drop.edge.as_ref())
                    .filter(|(id, _)| *id == item.id)
                    .map(|(_, edge)| *edge);
                cards.push(card(
                    item,
                    content,
                    (column_index, index),
                    (dragged.as_ref() == Some(&item.id), edge),
                    (&self.id, &self.labels, actions.as_ref()),
                    window,
                    cx,
                ));
            }
            let id = ElementId::from((self.id.clone(), column.id.clone()));
            let target = drop
                .as_ref()
                .is_some_and(|drop| drop.edge.is_none() && drop.change.column == column.id);
            let (places, column_places) = (places.clone(), places.clone());
            let empty = self.empty.clone().filter(|_| cards.is_empty());
            columns.push(
                div()
                    .relative()
                    .min_w(length(if wide { MIN_COLUMN } else { 0. }))
                    .when(wide, |this| this.flex_1())
                    .rounded(length(metrics.radius_xl))
                    .bg(color(theme.palette.surface))
                    .p(length(metrics.space_3))
                    .child(
                        canvas(
                            move |bounds, _, _| {
                                let mut places = column_places.borrow_mut();
                                if places.columns.len() <= column_index {
                                    places.columns.resize(column_index + 1, Bounds::default());
                                }
                                places.columns[column_index] = bounds;
                            },
                            |_, _, _, _| {},
                        )
                        .absolute()
                        .inset_0(),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .gap(length(metrics.space_2))
                            .px(length(metrics.space_1))
                            .pb(length(metrics.space_3))
                            .child(
                                Heading::new(column.label.clone())
                                    .id((id.clone(), "title"))
                                    .level(self.heading_level)
                                    .size(HeadingSize::Sm),
                            )
                            .child(line(
                                (id.clone(), "count"),
                                div()
                                    .flex_none()
                                    .text_color(color(theme.palette.text_muted))
                                    .text_size(theme.font_size(metrics.font_sm, window))
                                    .font_features(tabular_numbers()),
                                column.items.len().to_string().into(),
                            )),
                    )
                    .child(
                        div()
                            .on_children_prepainted(move |bounds, _, _| {
                                let mut places = places.borrow_mut();
                                if places.cards.len() <= column_index {
                                    places.cards.resize(column_index + 1, Vec::new());
                                }
                                places.cards[column_index] = bounds;
                            })
                            .id((id.clone(), "list"))
                            .role(Role::List)
                            .aria_label(column.label.clone())
                            .grid()
                            .grid_cols(in_row)
                            .items_start()
                            .gap(length(metrics.space_2))
                            .children(cards),
                    )
                    .children(empty.map(|empty| {
                        line(
                            (id.clone(), "empty"),
                            div()
                                .p(length(metrics.space_1))
                                .text_color(color(theme.palette.text_muted))
                                .text_size(theme.font_size(metrics.font_sm, window)),
                            empty.into(),
                        )
                    }))
                    .when(target, |this| {
                        this.child(
                            div()
                                .absolute()
                                .inset_0()
                                .border_2()
                                .border_color(color(theme.palette.focus))
                                .rounded(length(metrics.radius_xl)),
                        )
                    }),
            );
        }
        let columns = div()
            .id((self.id.clone(), "columns"))
            .w_full()
            .flex()
            .gap(length(metrics.space_4))
            .map(|this| {
                if wide {
                    this.overflow_x_scroll()
                        .restrict_scroll_to_axis()
                        .track_scroll(&scroll)
                } else {
                    this.flex_col()
                }
            })
            .children(columns);
        root.w_full()
            .min_w_0()
            .when_some(actions, |this, actions| {
                this.on_drag_move({
                    let actions = actions.clone();
                    move |event: &DragMoveEvent<DraggedCard>, _, cx| actions.drag_over(event, cx)
                })
                .on_drop(move |dragged: &DraggedCard, window, cx| {
                    if dragged.board == actions.id {
                        actions.finish(window, cx);
                    }
                })
            })
            .child(columns)
            .children(message.map(|message| announcement(self.id, message)))
    }
}

/// A card. `shown` is whether a person drags it, and the side with the line.
fn card(
    item: &BoardItem,
    content: Option<AnyElement>,
    place: (usize, usize),
    shown: (bool, Option<Edge>),
    board: (&ElementId, &BoardLabels, Option<&Rc<Actions>>),
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let (dragged, edge) = shown;
    let (board, labels, actions) = board;
    let id = ElementId::from((board.clone(), item.id.clone()));
    let linked = item.href.is_some() || item.on_click.is_some();
    let link = linked.then(|| CoverLink::new(&id, window, cx));
    let label = (linked || content.is_none()).then(|| {
        let hovered = link.as_ref().is_some_and(|link| link.hovered(cx));
        let text = color(if linked {
            palette.text_strong
        } else {
            palette.text
        });
        let mut label = div().min_w_0().text_color(text).child(item.label.clone());
        if linked {
            label = label.font_weight(FontWeight(FONT_WEIGHT_MEDIUM));
        }
        label.text_style().underline = hovered.then_some(UnderlineStyle {
            thickness: px(1.),
            color: Some(text),
            wavy: false,
        });
        label
    });
    let cover = link.map(|link| {
        link.render(
            (id.clone(), "link").into(),
            item.label.clone(),
            metrics.radius_lg,
            follow(item.href.clone(), item.on_click.clone()),
            window,
            cx,
        )
    });
    let line_height = theme.font_size(metrics.font_md, window) * metrics.line_height_normal;
    let button = actions.map(|actions| {
        let button = actions.menu(place, labels, &theme, window, cx);
        // In the middle of the first line.
        div()
            .flex()
            .flex_none()
            .items_center()
            .h(line_height)
            .child(button)
    });
    let shadows = shadow(if theme.dark {
        SHADOW_XS_DARK
    } else {
        SHADOW_XS_LIGHT
    });
    div()
        .id(id)
        .role(Role::ListItem)
        .aria_label(item.label.clone())
        .relative()
        .flex()
        .min_w_0()
        .items_start()
        .gap(length(metrics.space_1))
        .p(length(metrics.space_3))
        .border_1()
        .border_color(color(palette.border))
        .rounded(length(metrics.radius_lg))
        .bg(color(palette.surface_raised))
        .shadow(shadows)
        .when(dragged, |this| this.opacity(0.5))
        .when_some(actions, |this, actions| {
            let dragged = DraggedCard {
                board: board.clone(),
                id: item.id.clone(),
                label: item.label.clone(),
            };
            let (actions, item) = (actions.clone(), item.id.clone());
            this.pr(length(metrics.space_1))
                .cursor_grab()
                .on_drag(dragged, |dragged, _, _, cx| cx.new(|_| dragged.clone()))
                .on_key_down(move |event, window, cx| actions.key(&item, event, window, cx))
        })
        .children(cover)
        .child(
            div()
                .flex()
                .flex_col()
                .flex_1()
                .min_w_0()
                .gap(length(metrics.space_1))
                .line_height(relative(metrics.line_height_normal))
                .children(label)
                .children(content),
        )
        .children(button)
        .children(edge.map(|edge| drop_line(edge, &theme)))
        .into_any_element()
}

/// The line at the place of a drop, in the middle of the gap.
fn drop_line(edge: Edge, theme: &Theme) -> impl IntoElement + use<> {
    let outside = length(theme.metrics.space_2 / -2. - 2.);
    let mark = div().absolute().bg(color(theme.palette.focus));
    match edge {
        Edge::Top => mark.left_0().right_0().h(px(2.)).top(outside),
        Edge::Bottom => mark.left_0().right_0().h(px(2.)).bottom(outside),
        Edge::Left => mark.top_0().bottom_0().w(px(2.)).left(outside),
        Edge::Right => mark.top_0().bottom_0().w(px(2.)).right(outside),
    }
}

#[cfg(test)]
mod tests {
    use gpui::{point, size};

    use super::*;

    fn columns() -> Vec<BoardColumn> {
        let items = |ids: &[&'static str]| {
            ids.iter()
                .map(|id| BoardItem::new(*id, *id))
                .collect::<Vec<_>>()
        };
        vec![
            BoardColumn::new("open", "Open", items(&["a", "b", "c"])),
            BoardColumn::new("done", "Done", items(&["d"])),
        ]
    }

    fn moved(id: &'static str, column: &'static str, before: Option<&'static str>) -> String {
        let change = BoardMove {
            id: id.into(),
            column: column.into(),
            before: before.map(Into::into),
        };
        move_board_items(&columns(), &change)
            .iter()
            .map(|column| column.items.iter().map(|item| item.id.as_ref()).collect())
            .collect::<Vec<String>>()
            .join(" ")
    }

    #[test]
    fn cards_move() {
        assert_eq!(moved("a", "open", Some("c")), "bac d");
        assert_eq!(moved("a", "open", None), "bca d");
        assert_eq!(moved("b", "done", Some("d")), "ac bd");
        assert_eq!(moved("b", "done", None), "ac db");
        assert_eq!(moved("b", "open", Some("b")), "abc d");
        assert_eq!(moved("b", "none", None), "abc d");
    }

    #[test]
    fn the_pointer_gives_a_place() {
        let card = |x: f32, y: f32| Bounds::new(point(px(x), px(y)), size(px(100.), px(40.)));
        let at = |x: f32, y: f32| point(px(x), px(y));
        let one = [card(0., 0.), card(0., 50.)];
        assert_eq!(drop_index(&one, at(10., 5.)), (0, Some((0, Edge::Top))));
        assert_eq!(drop_index(&one, at(10., 45.)), (1, Some((1, Edge::Top))));
        assert_eq!(drop_index(&one, at(10., 95.)), (2, Some((1, Edge::Bottom))));
        assert_eq!(drop_index(&[], at(10., 95.)), (0, None));
        let row = [card(0., 0.), card(110., 0.), card(0., 50.)];
        assert_eq!(drop_index(&row, at(120., 5.)), (1, Some((1, Edge::Left))));
        assert_eq!(drop_index(&row, at(200., 5.)), (2, Some((1, Edge::Right))));
    }
}
