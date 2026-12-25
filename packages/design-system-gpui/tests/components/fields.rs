use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    Button, Field, FieldLayout, FieldList, FieldListRow, FieldRow, Fieldset, Form, Switch,
    TextField, TextFieldState,
};
use gpui::{
    AnyElement, App, Entity, Focusable as _, IntoElement as _, ParentElement as _, SharedString,
    Styled as _, TestAppContext, Window, div, px,
};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, labels, nodes, press, settle, show};

fn text(id: &'static str, window: &mut Window, cx: &mut App) -> Entity<TextFieldState> {
    window.use_keyed_state(id, cx, TextFieldState::new)
}

/// The bounds of the frame of a text field.
fn bounds(window: &Window, state: &Entity<TextFieldState>) -> gpui::Bounds<gpui::Pixels> {
    window.find(("text-field", state.entity_id())).bounds()
}

#[gpui_kit::test]
fn enter_submits_a_form_that_is_not_pending(cx: &mut TestAppContext) {
    let submits = Rc::new(RefCell::new(0));
    let pending = Rc::new(RefCell::new(false));
    let mut cx = show(cx, {
        let (submits, pending) = (submits.clone(), pending.clone());
        move |window, cx| {
            let submits = submits.clone();
            Form::new("form")
                .pending(*pending.borrow())
                .on_submit(move |_, _| *submits.borrow_mut() += 1)
                .child(TextField::new(&text("name", window, cx)).label("Name"))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(*submits.borrow(), 1);
    *pending.borrow_mut() = true;
    act(&mut cx, |window, _| window.refresh());
    press(&mut cx, &["enter"]);
    assert_eq!(*submits.borrow(), 1);
}

#[gpui_kit::test]
fn a_new_error_gets_the_focus_and_is_in_the_summary(cx: &mut TestAppContext) {
    let error = Rc::new(RefCell::new(None::<SharedString>));
    let mut cx = show(cx, {
        let error = error.clone();
        move |window, cx| {
            let (first, second) = (text("first", window, cx), text("second", window, cx));
            let error = error.borrow().clone();
            Form::new("form")
                .errors(error.clone().map(|error| (second.focus_handle(cx), error)))
                .summary("Correct these fields")
                .child(TextField::new(&first).label("First"))
                .child(TextField::new(&second).label("Second").error(error))
                .into_any_element()
        }
    });
    assert!(labels(&mut cx, "Link").is_empty());
    *error.borrow_mut() = Some("Enter a name.".into());
    act(&mut cx, |window, _| window.refresh());
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Group"), ["Correct these fields"]);
    assert_eq!(labels(&mut cx, "Link"), ["Enter a name."]);
    cx.simulate_input("Ada");
    let inputs = nodes(&mut cx, "TextInput");
    let second = inputs.iter().find(|node| node["value"] == "Ada").unwrap();
    assert_eq!(second["label"], "Second, Enter a name.");
}

#[gpui_kit::test]
fn a_disabled_fieldset_disables_its_controls(cx: &mut TestAppContext) {
    let clicks = Rc::new(RefCell::new(0));
    let mut cx = show(cx, {
        let clicks = clicks.clone();
        move |window, cx| {
            let clicks = clicks.clone();
            Fieldset::new("domain", "Custom domain")
                .description("Your plan has no custom domain.")
                .disabled(true)
                .child(TextField::new(&text("name", window, cx)).label("Domain"))
                .child(Switch::new("redirect", "Redirect"))
                .child(Button::new("save", "Save").on_click(move |_, _, _| {
                    *clicks.borrow_mut() += 1;
                }))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| window.click("save", cx));
    act(&mut cx, |window, _| {
        assert_eq!(window.find("save").disabled(), Some(true));
        assert_eq!(window.find("redirect").disabled(), Some(true));
    });
    assert_eq!(*clicks.borrow(), 0);
    let group = nodes(&mut cx, "Group").remove(0);
    assert_eq!(group["label"], "Custom domain");
    assert_eq!(group["description"], "Your plan has no custom domain.");
}

#[gpui_kit::test]
fn a_click_on_the_label_of_a_field_focuses_its_control(cx: &mut TestAppContext) {
    let mut cx = show(cx, |window, cx| {
        let state = text("link", window, cx);
        Field::new("Invite link")
            .focus_handle(&state.focus_handle(cx))
            .hint("Send it to one person.")
            .child(TextField::new(&state).accessibility_label("Invite link"))
            .into_any_element()
    });
    cx.simulate_click(gpui::point(px(10.), px(10.)), Default::default());
    cx.simulate_input("x");
    assert_eq!(nodes(&mut cx, "TextInput")[0]["value"], "x");
    assert_eq!(labels(&mut cx, "Label"), ["Send it to one person."]);
}

#[gpui_kit::test]
fn labels_are_at_the_side_only_in_a_wide_layout(cx: &mut TestAppContext) {
    let fields: Rc<RefCell<Vec<Entity<TextFieldState>>>> = Rc::default();
    let mut cx = show(cx, {
        let fields = fields.clone();
        move |window, cx| {
            let mut states = Vec::new();
            let mut layout = |id: &'static str, width: f32| {
                let state = text(id, window, cx);
                states.push(state.clone());
                div().w(px(width)).child(
                    FieldLayout::new(id)
                        .label_width(100.)
                        .child(TextField::new(&state).label("Name"))
                        .child(Button::new((id, 1usize), "Save")),
                )
            };
            let content = div()
                .child(layout("wide", 400.))
                .child(layout("narrow", 200.));
            *fields.borrow_mut() = states;
            content.into_any_element()
        }
    });
    settle(&mut cx);
    act(&mut cx, |window, _| {
        let fields = fields.borrow();
        let (wide, narrow) = (bounds(window, &fields[0]), bounds(window, &fields[1]));
        assert_eq!((wide.left(), wide.size.width), (px(109.), px(291.)));
        assert_eq!((narrow.left(), narrow.size.width), (px(0.), px(200.)));
        assert_eq!(window.find(("wide", 1usize)).bounds().left(), px(109.));
        assert_eq!(window.find(("narrow", 1usize)).bounds().left(), px(0.));
    });
}

#[gpui_kit::test]
fn the_controls_of_a_row_share_its_width(cx: &mut TestAppContext) {
    let fields: Rc<RefCell<Vec<Entity<TextFieldState>>>> = Rc::default();
    let mut cx = show(cx, {
        let fields = fields.clone();
        move |window, cx| {
            let (x, y) = (text("x", window, cx), text("y", window, cx));
            *fields.borrow_mut() = vec![x.clone(), y.clone()];
            div()
                .w(px(208.))
                .child(
                    FieldRow::new("position", "Position")
                        .hint("In pixels.")
                        .child(TextField::new(&x).accessibility_label("Position X"))
                        .child(TextField::new(&y).accessibility_label("Position Y")),
                )
                .into_any_element()
        }
    });
    act(&mut cx, |window, _| {
        let fields = fields.borrow();
        let (x, y) = (bounds(window, &fields[0]), bounds(window, &fields[1]));
        assert_eq!((x.size.width, y.size.width), (px(101.), px(101.)));
        assert_eq!(y.left() - x.right(), px(6.));
    });
    let group = nodes(&mut cx, "Group").remove(0);
    assert_eq!(group["label"], "Position");
    assert_eq!(group["description"], "In pixels.");
}

fn guests(
    rows: Rc<RefCell<Vec<usize>>>,
    width: f32,
) -> impl Fn(&mut Window, &mut App) -> AnyElement {
    move |window, cx| {
        let ids = rows.borrow().clone();
        let fields: Vec<_> = ids
            .iter()
            .map(|id| window.use_keyed_state(("guest", *id), cx, TextFieldState::new))
            .collect();
        let (add, remove) = (rows.clone(), rows.clone());
        div()
            .w(px(width))
            .child(
                FieldList::new("guests")
                    .label("Guests")
                    .add_label("Add guest")
                    .max(3)
                    .on_add(move |window, _| {
                        let next = add.borrow().iter().max().map_or(1, |id| id + 1);
                        add.borrow_mut().push(next);
                        window.refresh();
                    })
                    .on_remove(move |index, window, _| {
                        remove.borrow_mut().remove(index);
                        window.refresh();
                    })
                    .rows(
                        ids.iter()
                            .zip(&fields)
                            .enumerate()
                            .map(|(index, (id, field))| {
                                FieldListRow::new(("row", *id), format!("Guest {}", index + 1))
                                    .child(TextField::new(field).label("Name"))
                            }),
                    ),
            )
            .into_any_element()
    }
}

#[gpui_kit::test]
fn rows_of_a_list_are_added_and_removed_with_the_keyboard(cx: &mut TestAppContext) {
    let rows = Rc::new(RefCell::new(vec![1]));
    let mut cx = show(cx, guests(rows.clone(), 400.));
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Group"), ["Guest 1", "Guests"]);
    // The field, its remove button, and the add button.
    press(&mut cx, &["tab", "tab", "tab", "enter"]);
    settle(&mut cx);
    assert_eq!(*rows.borrow(), [1, 2]);
    // The new field has the focus.
    cx.simulate_input("Ada");
    let inputs = nodes(&mut cx, "TextInput");
    assert!(
        inputs.iter().any(|node| node["value"] == "Ada"),
        "{inputs:?}"
    );
    press(&mut cx, &["shift-tab", "enter"]);
    settle(&mut cx);
    assert_eq!(*rows.borrow(), [2]);
    assert_eq!(labels(&mut cx, "Status"), ["Removed Guest 1"]);
    // The remove button of the next row has the focus.
    press(&mut cx, &["enter"]);
    settle(&mut cx);
    assert!(rows.borrow().is_empty());
    // And now the add button.
    press(&mut cx, &["enter"]);
    settle(&mut cx);
    press(&mut cx, &["tab", "tab", "enter"]);
    settle(&mut cx);
    press(&mut cx, &["tab", "tab", "enter"]);
    settle(&mut cx);
    assert_eq!(rows.borrow().len(), 3);
    act(&mut cx, |window, _| {
        assert_eq!(
            window
                .find(gpui::ElementId::from((
                    gpui::ElementId::from("guests"),
                    "add-button"
                )))
                .disabled(),
            Some(true)
        );
    });
}

/// Screen readers get each message, also of fields next to each other with the same text.
#[gpui_kit::test]
fn each_message_is_in_the_accessibility_tree(cx: &mut TestAppContext) {
    let mut cx = show(cx, |window, cx| {
        let mut field = |id| TextField::new(&text(id, window, cx)).error(Some("Enter a text."));
        let fields = [field("first"), field("last")];
        div()
            .children(fields)
            .child(
                Fieldset::new("one", "One")
                    .description("About")
                    .error(Some("Wrong")),
            )
            .child(
                Fieldset::new("two", "Two")
                    .description("About")
                    .error(Some("Wrong")),
            )
            .into_any_element()
    });
    let alerts = labels(&mut cx, "Alert");
    assert_eq!(alerts, ["Enter a text.", "Enter a text.", "Wrong", "Wrong"]);
}
