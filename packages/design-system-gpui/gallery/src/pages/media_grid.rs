use cofob_design_system::{MediaGrid, MediaGridVariant, MediaItem};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::{lake, ridge, trees},
    example::{drawing, page, wide_example},
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let colors = [
        ("Orange", "#fdba74"),
        ("Green", "#86efac"),
        ("Blue", "#7dd3fc"),
        ("Purple", "#d8b4fe"),
        ("Red", "#fca5a5"),
    ];
    let tiles = colors.map(|(name, color)| {
        let image = drawing(&format!(
            r#"viewBox="0 0 16 9" width="1280" height="720"><path fill="{color}" d="M0 0h16v9H0"/>"#
        ));
        MediaItem::new(image, name)
    });
    page(window, cx)
        .child(wide_example(
            "Basic",
            MediaGrid::new("basic")
                .item(MediaItem::new(ridge(), "A ridge at sunset"))
                .item(MediaItem::new(lake(), "A lake between two hills")),
        ))
        .child(wide_example(
            "With captions",
            MediaGrid::new("captions")
                .item(MediaItem::new(trees(), "Green trees").caption("Summer"))
                .item(MediaItem::new(ridge(), "An orange sky").caption("Autumn")),
        ))
        .child(wide_example(
            "With links",
            MediaGrid::new("links")
                .item(
                    MediaItem::new(lake(), "Lakes")
                        .href("https://design.cofob.dev/components/media-grid/"),
                )
                .item(
                    MediaItem::new(trees(), "Forests")
                        .href("https://design.cofob.dev/components/figure/"),
                ),
        ))
        .child(wide_example(
            "Tiles",
            MediaGrid::new("tiles")
                .variant(MediaGridVariant::Tiles)
                .items(tiles),
        ))
}
