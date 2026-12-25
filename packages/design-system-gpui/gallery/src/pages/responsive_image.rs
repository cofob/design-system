use std::sync::Arc;

use cofob_design_system::{Grid, ResponsiveImage};
use gpui::{App, Div, Image, ObjectFit, ParentElement as _, Window};

use crate::example::{drawing, page, portrait, wide_example};

fn landscape(sky: &str, ground: &str, line: &str) -> Arc<Image> {
    drawing(&format!(
        r##"width="1280" height="720" viewBox="0 0 16 9"><path fill="{sky}" d="M0 0h16v9H0"/><path fill="{ground}" d="{line}"/>"##
    ))
}

const HILLS: &str = "m0 9 5-5 4 3 3-3 4 5";

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let day = landscape("#7dd3fc", "#166534", HILLS);
    let ridge = landscape("#fdba74", "#475569", "m0 9 7-7 9 7");
    let night = landscape("#1e293b", "#052e16", HILLS);
    let fits = Grid::new("fits")
        .columns(2)
        .child(ResponsiveImage::new(portrait(), "A person").caption("Cover"))
        .child(
            ResponsiveImage::new(portrait(), "A person")
                .fit(ObjectFit::Contain)
                .caption("Contain"),
        );

    page(window, cx)
        .child(wide_example(
            "Basic",
            ResponsiveImage::new(day.clone(), "A lake between two hills"),
        ))
        .child(wide_example(
            "With a caption",
            ResponsiveImage::new(ridge, "A ridge at sunset").caption("The ridge from the south."),
        ))
        .child(wide_example(
            "Dark theme image",
            ResponsiveImage::new(day, "The lake by day").dark_image(night, "The lake at night"),
        ))
        .child(wide_example("Aspect ratio and fit", fits))
}
