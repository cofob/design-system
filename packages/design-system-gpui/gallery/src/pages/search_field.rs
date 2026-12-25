use cofob_design_system::{Gap, SearchField, Size, Stack, Text, TextEvent, TextFieldState};
use gpui::{App, AppContext as _, Div, Entity, ParentElement as _, SharedString, Subscription, Window};

use crate::example::{column, example, page, text};

/// A search that runs on Enter.
struct Search {
    field: Entity<TextFieldState>,
    query: SharedString,
    _submit: Subscription,
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let query = text("query", "", window, cx);
    let orders = text("orders", "Mira", window, cx);
    let logs = text("logs", "status:", window, cx);
    let small = text("small", "", window, cx);
    let medium = text("medium", "", window, cx);
    let large = text("large", "", window, cx);
    let filter = text("filter", "", window, cx);
    let needle = filter.read(cx).value(cx).to_lowercase();
    let cities = ["Belgrade", "Berlin", "Lisbon"]
        .into_iter()
        .filter(|city| city.to_lowercase().contains(&needle));
    let search = window.use_keyed_state("search", cx, |window, cx| {
        let field = cx.new(|cx| TextFieldState::new(window, cx));
        let submit = cx.subscribe(&field, |search: &mut Search, field, event, cx| {
            if *event == TextEvent::Submit {
                search.query = field.read(cx).value(cx);
                cx.notify();
            }
        });
        Search {
            field,
            query: SharedString::default(),
            _submit: submit,
        }
    });
    let search = search.read(cx);
    let result = if search.query.is_empty() {
        "Press Enter to search.".into()
    } else {
        format!("Results for {}", search.query)
    };

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(SearchField::new(&query).label("Search")),
        ))
        .child(example(
            "Placeholder and clear button",
            form().child(
                SearchField::new(&orders)
                    .label("Search orders")
                    .placeholder("Number or customer")
                    .clear_label("Clear order search")
                    .hint("Press Escape to clear."),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                SearchField::new(&logs)
                    .label("Search logs")
                    .error(Some("Enter a value after the colon.")),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new()
                    .child(SearchField::new(&small).label("Small").size(Size::Sm))
                    .child(SearchField::new(&medium).label("Medium"))
                    .child(SearchField::new(&large).label("Large").size(Size::Lg)),
            ),
        ))
        .child(example(
            "Filter a list",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(SearchField::new(&filter).label("Filter cities"))
                    .child(
                        Stack::new()
                            .gap(Gap::None)
                            .list("cities", "Cities")
                            .children(cities.map(|city| Text::new(city).id(city))),
                    ),
            ),
        ))
        .child(example(
            "Search on Enter",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(SearchField::new(&search.field).label("Search documents"))
                    .child(Text::new(result)),
            ),
        ))
}
