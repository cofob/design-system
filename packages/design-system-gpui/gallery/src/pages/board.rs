use std::rc::Rc;

use cofob_design_system::{Board, BoardColumn, BoardItem, BoardLabels, Size, Text, TextTone, move_board_items};
use gpui::{App, Div, ElementId, ParentElement as _, Window};

use crate::example::{page, wide_example};

/// A board that keeps its columns.
fn board(
    id: &'static str,
    columns: impl FnOnce() -> Vec<BoardColumn>,
    window: &mut Window,
    cx: &mut App,
) -> Board {
    let state = window.use_keyed_state((ElementId::from(id), "columns"), cx, |_, _| columns());
    let columns = state.read(cx).clone();
    Board::new(id, columns).on_move(move |change, _, cx| {
        state.update(cx, |columns, cx| {
            *columns = move_board_items(columns, change);
            cx.notify();
        });
    })
}

fn basic(window: &mut Window, cx: &mut App) -> Board {
    let columns = || {
        vec![
            BoardColumn::new(
                "open",
                "Open",
                [
                    BoardItem::new("tent", "Buy a tent"),
                    BoardItem::new("map", "Print the map"),
                ],
            ),
            BoardColumn::new(
                "active",
                "In progress",
                [BoardItem::new("train", "Book the train")],
            ),
            BoardColumn::new("done", "Done", []),
        ]
    };
    board("tasks", columns, window, cx).empty("No tasks")
}

fn links(window: &mut Window, cx: &mut App) -> Board {
    let issue = |id: &'static str, label: &'static str| {
        BoardItem::new(id, label).href(format!("https://design.cofob.dev/components/board/#issue-{id}"))
    };
    let columns = || {
        vec![
            BoardColumn::new(
                "review",
                "Review",
                [issue("42", "Dark theme"), issue("57", "Faster search")],
            ),
            BoardColumn::new("released", "Released", [issue("38", "Offline mode")]),
        ]
    };
    board("issues", columns, window, cx)
        .heading_level(3)
        .item(|issue, _, _| {
            Text::new(match issue.id.as_ref() {
                "42" => "Mira, Due on Monday",
                "57" => "Noor, Due on Friday",
                _ => "Tariq, Since May",
            })
            .size(Size::Sm)
            .tone(TextTone::Muted)
        })
}

fn german(window: &mut Window, cx: &mut App) -> Board {
    let columns = || {
        vec![
            BoardColumn::new("offen", "Offen", [BoardItem::new("brot", "Brot kaufen")]),
            BoardColumn::new("fertig", "Fertig", []),
        ]
    };
    board("aufgaben", columns, window, cx)
        .empty("Keine Aufgaben")
        .labels(BoardLabels {
            move_item: Rc::new(|label| format!("{label} verschieben").into()),
            up: "Nach oben".into(),
            down: "Nach unten".into(),
            to: Rc::new(|column| format!("Nach {column}").into()),
            moved: Rc::new(|label, column, position, count| {
                format!("{label}: {column}, {position} von {count}").into()
            }),
        })
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example("Basic", basic(window, cx)))
        .child(wide_example("Cards with links", links(window, cx)))
        .child(wide_example(
            "Without moving",
            Board::new(
                "meals",
                [
                    BoardColumn::new("monday", "Monday", [BoardItem::new("soup", "Soup")]),
                    BoardColumn::new("tuesday", "Tuesday", [BoardItem::new("pasta", "Pasta")]),
                ],
            ),
        ))
        .child(wide_example("Translated", german(window, cx)))
}
