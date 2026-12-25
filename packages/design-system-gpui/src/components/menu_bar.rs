use std::rc::Rc;

use gpui::{
    Action, AnyElement, App, ElementId, Entity, FocusHandle, Global, InteractiveElement as _,
    IntoElement, KeyBinding, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Subscription, Window, actions, div,
};
use gpui_kit::base::ElementExt as _;

use crate::{
    components::menu::{Check, Menu, MenuEntry, MenuItem, MenuState, SelectHandler, menu_props},
    shortcut,
    theme::Size,
};

/// The menus of an application. On macOS they are in the menu bar of the system, and the element is empty.
#[derive(IntoElement)]
pub struct MenuBar {
    id: ElementId,
    label: SharedString,
    entries: Vec<MenuEntry>,
    size: Size,
    on_select: Option<SelectHandler>,
}

menu_props!(MenuBar);

impl MenuBar {
    /// The label is the name for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            entries: Vec::new(),
            size: Size::default(),
            on_select: None,
        }
    }
}

impl RenderOnce for MenuBar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        if cfg!(target_os = "macos") {
            set_system_menu(&self.entries, self.on_select, window, cx);
            return div().absolute().into_any_element();
        }
        self.bar(window, cx)
    }
}

/// The focus of the bar.
struct Bar {
    focus: FocusHandle,
    /// The element that had the focus before a click on the bar.
    back: Option<FocusHandle>,
    _focus_out: Subscription,
}

impl MenuBar {
    fn bar(self, window: &mut Window, cx: &mut App) -> AnyElement {
        let state = Menu::state(&self.id, window, cx);
        let bar = bar_state(&self.id, &state, window, cx);
        let focus = bar.read(cx).focus.clone();
        let menu = Menu {
            id: self.id.clone(),
            label: self.label.clone(),
            entries: self.entries.into(),
            size: self.size,
            bar: true,
            state: state.clone(),
            focus: focus.clone(),
            on_select: self.on_select,
            close: Rc::new({
                let bar = bar.clone();
                move |window, cx| {
                    state.update(cx, |state, cx| {
                        state.close_submenus();
                        cx.notify();
                    });
                    let (back, focus) =
                        bar.update(cx, |bar, _| (bar.back.take(), bar.focus.clone()));
                    if focus.contains_focused(window, cx) {
                        back.unwrap_or(focus).focus(window, cx);
                    }
                }
            }),
        };
        menu.start_bar(cx);
        let items = menu.bar_items(window, cx);
        let layer = menu.bar_menu(window, cx);
        let (bounds, outside) = (menu.clone(), menu.clone());
        menu.root(
            div()
                .id(self.id)
                .role(Role::MenuBar)
                .aria_label(self.label)
                .track_focus(&focus.clone().tab_stop(true)),
        )
        .capture_any_mouse_down(move |_, window, cx| {
            if !focus.contains_focused(window, cx) {
                let back = window.focused(cx);
                bar.update(cx, |bar, _| bar.back = back);
            }
        })
        .on_mouse_down_out(move |event, window, cx| {
            if outside.is_submenu_open(cx) && !outside.contains(event.position, cx) {
                outside.close_submenus(window, cx);
            }
        })
        .on_prepaint(move |place, _, cx| bounds.bar_bounds(place, cx))
        .flex()
        .max_w_full()
        .overflow_x_scroll()
        .children(items)
        .children(layer)
        .into_any_element()
    }
}

fn bar_state(
    id: &ElementId,
    menu: &Entity<MenuState>,
    window: &mut Window,
    cx: &mut App,
) -> Entity<Bar> {
    let menu = menu.clone();
    window.use_keyed_state((id.clone(), "bar"), cx, |window, cx| {
        let focus = cx.focus_handle();
        let focus_out = cx.on_focus_out(&focus, window, move |bar: &mut Bar, _, _, cx| {
            bar.back = None;
            menu.update(cx, |menu, cx| {
                menu.close_submenus();
                cx.notify();
            });
        });
        Bar {
            focus,
            back: None,
            _focus_out: focus_out,
        }
    })
}

/// An item of the system menu.
#[derive(Clone, PartialEq, Action)]
#[action(namespace = cofob_menu, no_json)]
struct SelectItem(SharedString);

actions!(cofob_menu, [Quit]);

/// What the menu bar of the system shows now.
#[derive(Default)]
struct SystemMenu {
    shown: String,
    bound: Vec<(String, SharedString)>,
    on_select: Option<SelectHandler>,
}

impl Global for SystemMenu {}

pub(crate) fn init(cx: &mut App) {
    cx.set_global(SystemMenu::default());
    if cfg!(target_os = "macos") {
        cx.bind_keys([KeyBinding::new("cmd-q", Quit, None)]);
        cx.on_action(|_: &Quit, cx| cx.quit());
    }
    cx.on_action(|SelectItem(id): &SelectItem, cx| {
        let id = id.clone();
        // The window that got the key is busy until the end of the event.
        cx.defer(move |cx| {
            let on_select = cx.global::<SystemMenu>().on_select.clone();
            if let (Some(on_select), Some(window)) = (on_select, cx.active_window()) {
                window
                    .update(cx, |_, window, cx| on_select(&id, window, cx))
                    .ok();
            }
        });
    });
}

fn set_system_menu(
    entries: &[MenuEntry],
    on_select: Option<SelectHandler>,
    window: &Window,
    cx: &mut App,
) {
    // Each window can have its own menus. The active one shows them.
    if !window.is_window_active() {
        return;
    }
    let shown = description(entries);
    let menu = cx.global_mut::<SystemMenu>();
    menu.on_select = on_select;
    if menu.shown == shown {
        return;
    }
    menu.shown = shown;
    let mut new = bindings(entries);
    new.retain(|binding| !menu.bound.contains(binding));
    menu.bound.extend(new.iter().cloned());
    // The system shows the keys that are bound to the action of an item.
    let new: Vec<KeyBinding> = new
        .into_iter()
        .filter_map(|(keys, id)| {
            KeyBinding::load(&keys, Box::new(SelectItem(id)), None, false, None, cx).ok()
        })
        .collect();
    cx.bind_keys(new);
    // The system gives the first menu the name of the application.
    let application = gpui::Menu::new("").items([gpui::MenuItem::action("Quit", Quit)]);
    let menus = system_items(entries)
        .into_iter()
        .filter_map(|item| match item {
            gpui::MenuItem::Submenu(menu) => Some(menu),
            _ => None,
        });
    cx.set_menus([application].into_iter().chain(menus));
}

/// Changes when the menus change.
fn description(entries: &[MenuEntry]) -> String {
    let item = |item: &MenuItem| {
        format!(
            "{:?} {:?} {:?} {:?} {} [{}]",
            item.id,
            item.label,
            item.shortcut,
            item.check,
            item.disabled,
            description(&item.submenu)
        )
    };
    let entry = |entry: &MenuEntry| match entry {
        MenuEntry::Item(entry) => item(entry),
        MenuEntry::Group(group) => group.items.iter().map(item).collect::<Vec<_>>().join("|"),
    };
    entries.iter().map(entry).collect::<Vec<_>>().join("\n")
}

/// The keys of the items with their identifiers.
fn bindings(entries: &[MenuEntry]) -> Vec<(String, SharedString)> {
    let mut bindings = Vec::new();
    for entry in entries {
        let items = match entry {
            MenuEntry::Item(item) => std::slice::from_ref(item),
            MenuEntry::Group(group) => &group.items,
        };
        for item in items {
            if let Some(keys) = item.shortcut.as_deref().and_then(shortcut::binding) {
                bindings.push((keys, item.id.clone()));
            }
            bindings.extend(self::bindings(&item.submenu));
        }
    }
    bindings
}

/// A menu of the first level needs a submenu, because the system has no items there.
fn system_items(entries: &[MenuEntry]) -> Vec<gpui::MenuItem> {
    let item = |item: &MenuItem| {
        if item.submenu.is_empty() {
            let checked = matches!(item.check, Check::Checkbox(true) | Check::Radio(true));
            gpui::MenuItem::action(item.label.clone(), SelectItem(item.id.clone()))
                .checked(checked)
                .disabled(item.disabled)
        } else {
            let menu = gpui::Menu::new(item.label.clone()).items(system_items(&item.submenu));
            gpui::MenuItem::submenu(menu.disabled(item.disabled))
        }
    };
    let mut items = Vec::new();
    for (index, entry) in entries.iter().enumerate() {
        match entry {
            MenuEntry::Item(entry) => items.push(item(entry)),
            MenuEntry::Group(group) => {
                if index > 0 {
                    items.push(gpui::MenuItem::separator());
                }
                items.extend(group.items.iter().map(item));
                if matches!(entries.get(index + 1), Some(MenuEntry::Item(_))) {
                    items.push(gpui::MenuItem::separator());
                }
            }
        }
    }
    items
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::MenuGroup;

    #[test]
    fn groups_have_separators() {
        let entries = [
            MenuItem::new("new", "New").shortcut("mod+n").into(),
            MenuGroup::new([MenuItem::new("grid", "Grid").checkbox(true)]).into(),
            MenuItem::new("export", "Export")
                .submenu([MenuItem::new("png", "PNG").shortcut("mod+shift+p")])
                .into(),
        ];
        let items = system_items(&entries);
        let names: Vec<&str> = items
            .iter()
            .map(|item| match item {
                gpui::MenuItem::Action { name, .. } => name.as_ref(),
                gpui::MenuItem::Submenu(menu) => menu.name.as_ref(),
                _ => "-",
            })
            .collect();
        assert_eq!(names, ["New", "-", "Grid", "-", "Export"]);
        assert!(items[2].is_checked());
        let names: Vec<SharedString> = bindings(&entries).into_iter().map(|(_, id)| id).collect();
        assert_eq!(names, ["new", "png"]);
    }
}
