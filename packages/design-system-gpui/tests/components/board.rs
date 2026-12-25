use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{Board, BoardColumn, BoardItem, Button, move_board_items};
use gpui::{
    ElementId, IntoElement as _, Modifiers, MouseButton, TestAppContext, VisualTestContext, point,
    px,
};

use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, press, settle, show};

type Columns = Rc<RefCell<Vec<BoardColumn>>>;

fn board(cx: &mut TestAppContext) -> (VisualTestContext, Columns, Rc<RefCell<Vec<&'static str>>>) {
    let columns: Columns = Rc::new(RefCell::new(vec![
        BoardColumn::new(
            "open",
            "Open",
            [
                BoardItem::new("tent", "Buy a tent"),
                BoardItem::new("map", "Print the map"),
            ],
        ),
        BoardColumn::new("done", "Done", []),
    ]));
    let clicks = Rc::new(RefCell::new(Vec::new()));
    let cx = show(cx, {
        let (columns, clicks) = (columns.clone(), clicks.clone());
        move |_, _| {
            let current = columns.borrow().clone();
            let shown = current.into_iter().map(|mut column| {
                for item in &mut column.items {
                    if item.id == "map" {
                        let clicks = clicks.clone();
                        *item = item
                            .clone()
                            .on_click(move |_, _, _| clicks.borrow_mut().push("card"));
                    }
                }
                column
            });
            let (columns, clicks) = (columns.clone(), clicks.clone());
            Board::new("board", shown)
                .item(move |item, _, _| {
                    let clicks = clicks.clone();
                    Button::new(more(&item.id), "More")
                        .on_click(move |_, _, _| clicks.borrow_mut().push("more"))
                })
                .on_move(move |change, window, _| {
                    let next = move_board_items(&columns.borrow(), change);
                    *columns.borrow_mut() = next;
                    window.refresh();
                })
                .into_any_element()
        }
    });
    (cx, columns, clicks)
}

fn more(id: &str) -> ElementId {
    format!("more-{id}").into()
}

fn order(columns: &Columns) -> String {
    let columns = columns.borrow();
    let ids = |column: &BoardColumn| {
        let ids: Vec<_> = column
            .items
            .iter()
            .map(|item| item.id.to_string())
            .collect();
        ids.join(" ")
    };
    columns.iter().map(ids).collect::<Vec<_>>().join(" | ")
}

#[gpui_kit::test]
fn cards_move_with_the_keyboard(cx: &mut TestAppContext) {
    let (mut cx, columns, _) = board(cx);
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "List"), ["Done", "Open"]);
    assert_eq!(labels(&mut cx, "ListItem").len(), 2);
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Move Buy a tent");
    press(&mut cx, &["alt-up"]);
    assert_eq!(order(&columns), "tent map | ");
    press(&mut cx, &["alt-down"]);
    assert_eq!(order(&columns), "map tent | ");
    assert_eq!(focused(&mut cx), "Move Buy a tent");
    assert_eq!(labels(&mut cx, "Status"), ["Buy a tent: Open, 2 of 2"]);
    press(&mut cx, &["alt-right"]);
    assert_eq!(order(&columns), "map | tent");
    assert_eq!(focused(&mut cx), "Move Buy a tent");
    assert_eq!(labels(&mut cx, "Status"), ["Buy a tent: Done, 1 of 1"]);
    press(&mut cx, &["alt-right"]);
    assert_eq!(order(&columns), "map | tent");
    press(&mut cx, &["alt-left"]);
    assert_eq!(order(&columns), "tent map | ");
}

#[gpui_kit::test]
fn cards_move_with_the_menu(cx: &mut TestAppContext) {
    let (mut cx, columns, _) = board(cx);
    settle(&mut cx);
    press(&mut cx, &["tab", "tab", "enter"]);
    settle(&mut cx);
    let items = labels(&mut cx, "MenuItem");
    assert_eq!(items.len(), 2, "{items:?}");
    press(&mut cx, &["end", "enter"]);
    settle(&mut cx);
    assert_eq!(order(&columns), "map | tent");
    assert_eq!(focused(&mut cx), "Move Buy a tent");
    assert_eq!(labels(&mut cx, "MenuItem").len(), 0);
}

#[gpui_kit::test]
fn cards_move_with_the_pointer(cx: &mut TestAppContext) {
    let (mut cx, columns, clicks) = board(cx);
    settle(&mut cx);
    let place = |cx: &mut VisualTestContext, id: &'static str| {
        act(cx, |window, _| window.find(more(id)).bounds().center())
    };
    let more = place(&mut cx, "map");
    cx.simulate_click(more, Modifiers::default());
    settle(&mut cx);
    assert_eq!(*clicks.borrow(), ["more"]);
    let text = more + point(px(0.), px(-30.));
    cx.simulate_click(text, Modifiers::default());
    assert_eq!(*clicks.borrow(), ["more", "card"]);

    let start = place(&mut cx, "tent") + point(px(100.), px(0.));
    // Above the first card is its own place.
    cx.simulate_mouse_down(start, MouseButton::Left, Modifiers::default());
    cx.simulate_mouse_move(
        start + point(px(0.), px(8.)),
        MouseButton::Left,
        Modifiers::default(),
    );
    cx.simulate_mouse_up(start, MouseButton::Left, Modifiers::default());
    settle(&mut cx);
    assert_eq!(order(&columns), "tent map | ");
    let end = more + point(px(100.), px(20.));
    cx.simulate_mouse_down(start, MouseButton::Left, Modifiers::default());
    cx.simulate_mouse_move(
        start + point(px(0.), px(8.)),
        MouseButton::Left,
        Modifiers::default(),
    );
    cx.simulate_mouse_move(end, MouseButton::Left, Modifiers::default());
    settle(&mut cx);
    cx.simulate_mouse_up(end, MouseButton::Left, Modifiers::default());
    settle(&mut cx);
    assert_eq!(order(&columns), "map tent | ");
    assert_eq!(clicks.borrow().len(), 2);
}
