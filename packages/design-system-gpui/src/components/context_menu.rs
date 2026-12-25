use std::rc::Rc;

use gpui::{
    AnyElement, App, Bounds, ElementId, Entity, InteractiveElement, IntoElement, KeyDownEvent,
    MouseButton, ParentElement, Pixels, Point, RenderOnce, SharedString, Styled as _, Window, div,
    prelude::FluentBuilder as _, px,
};
use gpui_kit::base::ElementExt;

use crate::{
    components::{
        dropdown_menu::press_outside,
        floating::Place,
        menu::{Menu, MenuEntry, SelectHandler, menu_props},
        open_state::{OpenProps, OpenState},
    },
    theme::Size,
};

type PositionHandler = Rc<dyn Fn(Option<Point<Pixels>>, &mut Window, &mut App)>;

/// A higher element is an area, such as a canvas, and not a row.
const LARGE_ELEMENT: Pixels = px(160.);

/// The actions for the element under the pointer. The menu key and Shift+F10 open it too.
#[derive(IntoElement)]
pub struct ContextMenu {
    id: ElementId,
    label: SharedString,
    entries: Vec<MenuEntry>,
    size: Size,
    on_select: Option<SelectHandler>,
    position: Option<Option<Point<Pixels>>>,
    on_position_change: Option<PositionHandler>,
    children: Vec<AnyElement>,
}

menu_props!(ContextMenu);

impl ContextMenu {
    /// The label is the name for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            entries: Vec::new(),
            size: Size::default(),
            on_select: None,
            position: None,
            on_position_change: None,
            children: Vec::new(),
        }
    }

    /// The place in the window where the menu is open. Set it to open the menu from code.
    pub fn position(mut self, position: Option<Point<Pixels>>) -> Self {
        self.position = Some(position);
        self
    }

    pub fn on_position_change(
        mut self,
        handler: impl Fn(Option<Point<Pixels>>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_position_change = Some(Rc::new(handler));
        self
    }
}

impl ParentElement for ContextMenu {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

#[derive(Default)]
struct Opened {
    position: Option<Point<Pixels>>,
    /// The element that has the menu.
    bounds: Bounds<Pixels>,
}

/// Gets the entries of the menu of a row.
pub(crate) type RowEntries<T> = Rc<dyn Fn(&T, &App) -> Vec<MenuEntry>>;
/// Gets the row and the identifier of the selected item.
pub(crate) type RowSelectHandler<T> = Rc<dyn Fn(&T, &SharedString, &mut Window, &mut App)>;

/// The place of the open menu and the places of the rows.
#[derive(Default)]
struct RowMenuState {
    open: Option<(SharedString, Point<Pixels>)>,
    bounds: std::collections::HashMap<SharedString, Bounds<Pixels>>,
}

/// One menu for all rows of a list. Only the open menu has entries.
#[derive(Clone)]
pub(crate) struct RowMenu {
    id: ElementId,
    state: Entity<RowMenuState>,
}

impl RowMenu {
    pub(crate) fn new(id: &ElementId, window: &mut Window, cx: &mut App) -> Self {
        Self {
            id: id.clone(),
            state: window
                .use_keyed_state((id.clone(), "row-menu"), cx, |_, _| RowMenuState::default()),
        }
    }

    /// Opens the menu on a press of the right button.
    pub(crate) fn attach<E: InteractiveElement + ElementExt>(
        &self,
        row: E,
        value: &SharedString,
    ) -> E {
        let (state, place) = (self.state.clone(), self.state.clone());
        let (value, id) = (value.clone(), value.clone());
        row.on_prepaint(move |bounds, _, cx| {
            place.update(cx, |state, _| state.bounds.insert(id.clone(), bounds));
        })
        .on_mouse_down(MouseButton::Right, move |event, window, cx| {
            cx.stop_propagation();
            window.prevent_default();
            state.update(cx, |state, cx| {
                state.open = Some((value.clone(), event.position));
                cx.notify();
            });
        })
    }

    /// Opens the menu below the row.
    pub(crate) fn open_at_row(&self, value: &SharedString, cx: &mut App) {
        self.state.update(cx, |state, cx| {
            let bounds = state.bounds.get(value).copied().unwrap_or_default();
            state.open = Some((value.clone(), bounds.bottom_left()));
            cx.notify();
        });
    }

    /// The open menu. `find` gets the row and its name.
    pub(crate) fn render<T: 'static>(
        &self,
        find: impl FnOnce(&SharedString) -> Option<(T, SharedString)>,
        entries: &RowEntries<T>,
        on_select: Option<RowSelectHandler<T>>,
        cx: &App,
    ) -> ContextMenu {
        let open = self.state.read(cx).open.clone();
        let row = open.and_then(|(value, position)| Some((find(&value)?, position)));
        let entries = row.as_ref().map(|((row, _), _)| entries(row, cx));
        let position = row
            .as_ref()
            .filter(|_| entries.as_ref().is_some_and(|entries| !entries.is_empty()))
            .map(|(_, position)| *position);
        let label = row.as_ref().map(|((_, name), _)| name.clone());
        let state = self.state.clone();
        ContextMenu::new((self.id.clone(), "menu"), label.unwrap_or_default())
            .items(entries.unwrap_or_default())
            .position(position)
            .on_position_change(move |position, _, cx| {
                state.update(cx, |state, cx| {
                    let row = state.open.take().map(|(row, _)| row);
                    state.open = row.zip(position);
                    cx.notify();
                });
            })
            .on_select(move |item, window, cx| {
                if let (Some(on_select), Some(((row, _), _))) = (&on_select, &row) {
                    on_select(row, item, window, cx);
                }
            })
    }
}

/// The menu key and Shift+F10.
pub(crate) fn is_menu_key(event: &KeyDownEvent) -> bool {
    match event.keystroke.key.as_str() {
        "menu" | "contextmenu" => true,
        "f10" => event.keystroke.modifiers.shift,
        _ => false,
    }
}

impl RenderOnce for ContextMenu {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let opened =
            window.use_keyed_state((self.id.clone(), "position"), cx, |_, _| Opened::default());
        let position = self.position.unwrap_or(opened.read(cx).position);
        let on_change = self.on_position_change;
        let set_position = {
            let opened = opened.clone();
            Rc::new(
                move |position: Option<Point<Pixels>>, window: &mut Window, cx: &mut App| {
                    opened.update(cx, |opened, cx| {
                        opened.position = position;
                        cx.notify();
                    });
                    if let Some(on_change) = &on_change {
                        on_change(position, window, cx);
                    }
                },
            )
        };
        let props = OpenProps {
            open: Some(position.is_some()),
            default_open: false,
            on_change: Some({
                let set_position = set_position.clone();
                Rc::new(move |_, window, cx| set_position(None, window, cx))
            }),
        };
        let state = OpenState::keyed(&self.id, props, window, cx);
        OpenState::close_on_focus_out(&state, window, cx);
        let focus = state.read(cx).focus.clone();
        let (open, changed) = OpenState::sync(&state, &focus, window, cx);
        let menu = Menu {
            id: self.id.clone(),
            label: self.label,
            entries: self.entries.into(),
            size: self.size,
            bar: false,
            state: Menu::state(&self.id, window, cx),
            focus,
            on_select: self.on_select,
            close: Rc::new({
                let state = state.clone();
                move |window, cx| OpenState::set(&state, false, window, cx)
            }),
        };
        if changed && open {
            menu.reset(cx);
        }
        let layer = position.map(|position| {
            press_outside(
                &state,
                &menu,
                menu.render(0, Place::Point(position), window, cx),
            )
        });
        let from_key = set_position.clone();
        let key_bounds = opened.clone();
        // Without children there is no element that opens it.
        let area = !self.children.is_empty();
        div()
            .id(self.id)
            .when(!area, |this| this.absolute())
            .when(area, |this| {
                this.on_prepaint(move |bounds, _, cx| {
                    opened.update(cx, |opened, _| opened.bounds = bounds);
                })
                .on_mouse_down(MouseButton::Right, move |event, window, cx| {
                    cx.stop_propagation();
                    window.prevent_default();
                    set_position(Some(event.position), window, cx);
                })
                .on_key_down(move |event, window, cx| {
                    if is_menu_key(event) {
                        cx.stop_propagation();
                        let bounds = key_bounds.read(cx).bounds;
                        let position = if bounds.size.height > LARGE_ELEMENT {
                            bounds.center()
                        } else {
                            bounds.bottom_left()
                        };
                        from_key(Some(position), window, cx);
                    }
                })
            })
            .children(self.children)
            .children(layer)
    }
}
