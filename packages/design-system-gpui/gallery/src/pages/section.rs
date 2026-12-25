use cofob_design_system::{
    Heading, HeadingSize, Section, SectionLayout, SectionSurface, Size, Text,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = Section::new("releases")
        .accessibility_label("Releases")
        .child(Heading::new("Releases").mb_2())
        .child(Text::new("Version 2.1 fixes keyboard focus in the menu."));
    let header = Section::new("projects")
        .eyebrow("Work")
        .title("Projects")
        .description("Open source tools and libraries.")
        .child(Text::new("Each project has a changelog."));
    let side_by_side = Section::new("shipping")
        .layout(SectionLayout::SideBySide)
        .title("Shipping")
        .title_size(HeadingSize::Md)
        .description("Orders from the last 30 days.")
        .w_full()
        .child(Text::new("We send an order on the next working day."))
        .child(Text::new("A letter takes two days, and a parcel takes four."));
    let surface = |id: &'static str, surface, text: &'static str| {
        Section::new(id).surface(surface).child(Text::new(text))
    };
    let surfaces = div()
        .flex()
        .gap_4()
        .child(surface("canvas", SectionSurface::Canvas, "Canvas").p_6())
        .child(surface("subtle", SectionSurface::Subtle, "Subtle"))
        .child(surface("accent", SectionSurface::Accent, "Accent"));
    let spacing = |id: &'static str, spacing, text: &'static str| {
        surface(id, SectionSurface::Subtle, text).spacing(spacing)
    };
    let spacings = div()
        .child(spacing("small", Size::Sm, "Small"))
        .child(spacing("medium", Size::Md, "Medium"))
        .child(spacing("large", Size::Lg, "Large"));

    page(window, cx)
        .child(example("Basic", basic))
        .child(example("Header", header))
        .child(example("Title next to the content", side_by_side))
        .child(example("Surfaces", surfaces))
        .child(example("Spacing", spacings))
}
