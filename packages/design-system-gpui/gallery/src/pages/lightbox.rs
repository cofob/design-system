use cofob_design_system::{
    Button, ButtonVariant, Figure, Lightbox, MediaItem, ResponsiveImage, Text,
};
use gpui::{
    App, Div, ObjectFit, ParentElement as _, Styled as _, StyledImage as _,
    Window, div, img,
};

use crate::{
    drawings::{lake, ridge, trees},
    example::{page, wide_example},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let hills = || MediaItem::new(lake(), "Green hills under a blue sky");
    let forest = || MediaItem::new(trees(), "Fir trees in a row");
    let sunset = || MediaItem::new(ridge(), "A dark ridge under an orange sky");
    page(window, cx)
        .child(wide_example(
            "Basic",
            Lightbox::new("basic", [hills(), forest(), sunset()]),
        ))
        .child(wide_example(
            "With captions",
            Lightbox::new(
                "captions",
                [
                    forest().caption("The forest in May"),
                    sunset().caption("The ridge at sunset"),
                ],
            ),
        ))
        .child(wide_example(
            "In a figure",
            Lightbox::new("figure", [sunset()]).content(|links, window, cx| {
                let image = div()
                    .w_full()
                    .aspect_ratio(16. / 9.)
                    .child(img(ridge()).size_full().object_fit(ObjectFit::Cover));
                Figure::new("figure-1", links.link(0, image, window, cx))
                    .number("1")
                    .caption("The ridge at sunset")
            }),
        ))
        .child(wide_example(
            "With ResponsiveImage",
            Lightbox::new("responsive", [hills()]).content(|links, window, cx| {
                let image =
                    ResponsiveImage::new(lake(), "Green hills under a blue sky").aspect_ratio(3.);
                links.link(0, image, window, cx)
            }),
        ))
        .child(wide_example(
            "Controlled",
            controlled([sunset(), hills()], window, cx),
        ))
        .child(wide_example(
            "Labels",
            Lightbox::new(
                "labels",
                [
                    MediaItem::new(lake(), "Grüne Hügel"),
                    MediaItem::new(trees(), "Tannen"),
                ],
            )
            .label("Bildansicht")
            .close_label("Schließen")
            .previous_label("Vorheriges Bild")
            .next_label("Nächstes Bild"),
        ))
}

fn controlled(items: [MediaItem; 2], window: &mut Window, cx: &mut App) -> Div {
    let state = window.use_keyed_state("controlled-index", cx, |_, _| None::<usize>);
    let index = *state.read(cx);
    let text = index.map_or("none".to_owned(), |index| (index + 1).to_string());
    let open = state.clone();
    div()
        .flex()
        .flex_col()
        .items_start()
        .w_full()
        .gap_4()
        .child(
            Lightbox::new("controlled", items)
                .index(index)
                .on_index_change(move |index, _, cx| {
                    state.update(cx, |state, cx| {
                        *state = index;
                        cx.notify();
                    });
                }),
        )
        .child(
            Button::new("view", "View photos")
                .variant(ButtonVariant::Secondary)
                .on_click(move |_, _, cx| {
                    open.update(cx, |open, cx| {
                        *open = Some(0);
                        cx.notify();
                    });
                }),
        )
        .child(Text::new(format!("Open image: {text}")))
}
