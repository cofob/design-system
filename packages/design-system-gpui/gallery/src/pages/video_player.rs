use cofob_design_system::VideoPlayer;
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    drawings::{fox, lake},
    example::{page, wide_example},
};

const URL: &str = "https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm";

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example(
            "Basic",
            VideoPlayer::new("basic", URL, "Chris waves"),
        ))
        .child(wide_example(
            "Caption",
            VideoPlayer::new("caption", URL, "Animated sticker")
                .caption("A sticker from the Chris pack."),
        ))
        .child(wide_example(
            "Poster",
            VideoPlayer::new("poster", URL, "Greeting").poster(fox()),
        ))
        .child(wide_example(
            "Aspect ratio",
            VideoPlayer::new("ratio", URL, "Wide video")
                .poster(lake())
                .aspect_ratio(21. / 9.),
        ))
        .child(wide_example(
            "Translated label",
            VideoPlayer::new("labels", URL, "Chris winkt").play_label("Abspielen"),
        ))
        .child(wide_example(
            "Disabled",
            VideoPlayer::new("disabled", URL, "Unavailable video").disabled(true),
        ))
}
