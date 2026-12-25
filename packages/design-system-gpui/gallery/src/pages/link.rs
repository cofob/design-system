use cofob_design_system::{Gap, Inline, Link, LinkUnderline, Text, TextTone};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = Text::new("Read the ")
        .child(Link::new("guide", "installation guide").href("https://design.cofob.dev/installation/"))
        .child(".");
    let external = Link::new("wcag", "WCAG 2.2")
        .href("https://www.w3.org/TR/WCAG22/")
        .external(true);
    let underline = Inline::new()
        .gap(Gap::Lg)
        .child(Link::new("blog", "Blog").underline(LinkUnderline::Always))
        .child(Link::new("projects", "Projects").underline(LinkUnderline::Hover))
        .child(Link::new("about", "About").underline(LinkUnderline::None));
    let quiet = Text::new("Written by ")
        .tone(TextTone::Muted)
        .child(Link::new("mira", "Mira").quiet(true))
        .child(".");

    page(window, cx)
        .child(example("Basic", basic))
        .child(example("External", external))
        .child(example("Underline", underline))
        .child(example("Quiet", quiet))
}
