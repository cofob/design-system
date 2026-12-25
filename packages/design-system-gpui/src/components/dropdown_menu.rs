use std::rc::Rc;

use gpui::{
    App, Bounds, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce,
    Window, accesskit::HasPopup, div,
};

use crate::{
    components::{
        floating::Place,
        menu::{Menu, MenuEntry, SelectHandler, menu_props},
        modal::with_trigger,
        open_state::{OpenProps, OpenState, open_props},
        tooltip::Side,
        trigger::{Opens, Trigger},
    },
    theme::{Size, Theme, length},
};

/// A list of actions that a button opens.
#[derive(IntoElement)]
pub struct DropdownMenu {
    id: ElementId,
    trigger: Trigger,
    entries: Vec<MenuEntry>,
    opening: OpenProps,
    placement: Side,
    size: Size,
    on_select: Option<SelectHandler>,
}

open_props!(DropdownMenu);
menu_props!(DropdownMenu);

impl DropdownMenu {
    pub fn new(id: impl Into<ElementId>, trigger: impl Into<Trigger>) -> Self {
        Self {
            id: id.into(),
            trigger: trigger.into(),
            entries: Vec::new(),
            opening: OpenProps::default(),
            placement: Side::Bottom,
            size: Size::default(),
            on_select: None,
        }
    }

    /// The default is below the button.
    pub fn placement(mut self, placement: Side) -> Self {
        self.placement = placement;
        self
    }
}

impl RenderOnce for DropdownMenu {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let state = OpenState::keyed(&self.id, self.opening, window, cx);
        OpenState::close_on_focus_out(&state, window, cx);
        let focus = state.read(cx).focus.clone();
        let (open, changed) = OpenState::sync(&state, &focus, window, cx);
        let menu = Menu {
            id: self.id.clone(),
            label: self.trigger.name(),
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
        let trigger = self.trigger.render(
            &self.id,
            Opens {
                popup: Some(HasPopup::Menu),
                open,
                shortcut: None,
                on_press: Rc::new(OpenState::toggle(&state)),
            },
        );
        let trigger = div()
            .on_key_down({
                let (state, menu) = (state.clone(), menu.state.clone());
                move |event, window, cx| {
                    let from_end = match event.keystroke.key.as_str() {
                        "down" => false,
                        "up" => true,
                        _ => return,
                    };
                    if !event.keystroke.modifiers.modified() {
                        cx.stop_propagation();
                        menu.update(cx, |menu, _| menu.from_end = from_end);
                        OpenState::set(&state, true, window, cx);
                    }
                }
            })
            .child(trigger);
        let trigger = OpenState::anchor(&state, trigger);
        let anchor = state.read(cx).trigger;
        let layer = (open && anchor != Bounds::default()).then(|| {
            let gap = length(Theme::current(window, cx).metrics.space_2);
            let place = Place::Side(anchor, self.placement, gap.to_pixels(window.rem_size()));
            press_outside(&state, &menu, menu.render(0, place, window, cx))
        });
        with_trigger(self.id, Some(trigger), layer)
    }
}

/// Closes the menu after a press outside of all its levels.
pub(crate) fn press_outside(
    state: &gpui::Entity<OpenState>,
    menu: &Menu,
    layer: impl IntoElement,
) -> gpui::AnyElement {
    let (state, menu) = (state.clone(), menu.clone());
    div()
        .on_mouse_down_out(move |event, window, cx| {
            if !menu.contains(event.position, cx) {
                OpenState::press_outside(&state, event.position, window, cx);
            }
        })
        .child(layer)
        .into_any_element()
}
