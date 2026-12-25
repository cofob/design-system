use std::{cell::RefCell, rc::Rc, sync::Arc};

use gpui::{
    AnyElement, App, AppContext as _, Context, ElementId, Entity, IntoElement, Render,
    TestAppContext, VisualTestContext, Window, WindowOptions,
};
use gpui_kit::test::TestWindowExt as _;
use serde_json::Value;

struct View<F>(F);

impl<F: Fn(&mut Window, &mut App) -> AnyElement + 'static> Render for View<F> {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        (self.0)(window, cx)
    }
}

/// Opens a window that shows the elements.
pub fn show(
    cx: &mut TestAppContext,
    render: impl Fn(&mut Window, &mut App) -> AnyElement + 'static,
) -> VisualTestContext {
    cx.update(cofob_design_system::init);
    cx.update(|cx| {
        cx.set_reduce_motion(true);
        cofob_design_system::open_window(WindowOptions::default(), cx, |_, cx| {
            cx.new(|_| View(render))
        })
        .detach();
    });
    cx.run_until_parked();
    let window = cx.windows()[0];
    let mut cx = VisualTestContext::from_window(window, cx);
    cx.simulate_accessibility_activation();
    act(&mut cx, |window, _| window.activate_window());
    cx
}

/// Runs the action and draws the result.
pub fn act<R>(cx: &mut VisualTestContext, action: impl FnOnce(&mut Window, &mut App) -> R) -> R {
    let result = cx.update(action);
    cx.run_until_parked();
    cx.update(|window, cx| {
        window.refresh();
        window.render_frame(cx);
    });
    result
}

/// The nodes that screen readers get and that have this role. They do not show the disabled and busy states.
pub fn nodes(cx: &mut VisualTestContext, role: &str) -> Vec<Value> {
    let json = cx
        .update(|window, _| window.debug_a11y_tree_json())
        .expect("an accessibility tree");
    let tree: Value = serde_json::from_str(&json).unwrap();
    tree["nodes"]
        .as_object()
        .unwrap()
        .values()
        .map(|node| node["aria"].clone())
        .filter(|node| node["role"] == role)
        .collect()
}

/// The sorted names of the nodes that have this role.
pub fn labels(cx: &mut VisualTestContext, role: &str) -> Vec<String> {
    let mut labels: Vec<String> = nodes(cx, role)
        .iter()
        // A text has a value and no label.
        .map(|node| node["label"].as_str().or(node["value"].as_str()))
        .map(|name| name.unwrap_or_default().to_string())
        .collect();
    labels.sort();
    labels
}

/// Draws the frames that a layout needs to know its width.
pub fn settle(cx: &mut VisualTestContext) {
    for _ in 0..3 {
        act(cx, |window, cx| window.simulate_next_frame(cx));
    }
}

/// Presses keys one after another.
pub fn press(cx: &mut VisualTestContext, keys: &[&str]) {
    for key in keys {
        let key = match key.strip_prefix("secondary-") {
            Some(key) if cfg!(target_os = "macos") => format!("cmd-{key}"),
            Some(key) => format!("ctrl-{key}"),
            None => (*key).to_string(),
        };
        act(cx, |window, cx| window.press(&key, cx));
    }
}

/// Opens a window with a component that has a state.
pub fn state<T: 'static>(
    cx: &mut TestAppContext,
    new: impl FnOnce(&mut Window, &mut Context<T>) -> T,
    render: impl Fn(&Entity<T>) -> AnyElement + 'static,
) -> (VisualTestContext, Entity<T>) {
    let slot: Rc<RefCell<Option<Entity<T>>>> = Rc::default();
    let mut cx = show(cx, {
        let slot = slot.clone();
        move |_, _| match &*slot.borrow() {
            Some(state) => render(state),
            None => gpui::Empty.into_any_element(),
        }
    });
    let state = cx.update(|window, cx| cx.new(|cx| new(window, cx)));
    *slot.borrow_mut() = Some(state.clone());
    act(&mut cx, |window, _| window.refresh());
    (cx, state)
}

/// The identifier of an option in a group or a list.
pub fn option(group: impl Into<ElementId>, value: &'static str) -> ElementId {
    ElementId::NamedChild(Arc::new(group.into()), value.into())
}

/// The name of the element that a screen reader reads, after the keyboard moved to it.
pub fn focused(cx: &mut VisualTestContext) -> String {
    let json = cx
        .update(|window, _| window.debug_a11y_tree_json())
        .expect("an accessibility tree");
    let tree: Value = serde_json::from_str(&json).unwrap();
    let id = [&tree["active_descendant_focus"], &tree["gpui_focus"]]
        .into_iter()
        .find_map(Value::as_str)
        .unwrap_or_default();
    tree["nodes"][id]["aria"]["label"]
        .as_str()
        .unwrap_or_default()
        .into()
}
