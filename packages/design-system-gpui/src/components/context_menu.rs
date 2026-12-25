use std::rc::Rc;

use gpui::{
    AnyElement, App, Bounds, ElementId, InteractiveElement as _, IntoElement, KeyDownEvent,
    MouseButton, ParentElement, Pixels, Point, RenderOnce, SharedString, Styled as _, Window, div,
    prelude::FluentBuilder as _, px,
};
use gpui_kit::base::ElementExt as _;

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
