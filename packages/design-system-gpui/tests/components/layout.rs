use cofob_design_system::{
    AppShell, Button, Gap, Grid, Inline, NarrowSide, Section, SectionLayout, Separator, Split,
    Stack, Text, ThemeProvider,
};
use gpui::{IntoElement as _, ParentElement as _, Styled as _, TestAppContext, div, px};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, labels, nodes, settle, show};

#[gpui_kit::test]
fn lists_have_items(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(
                Stack::new()
                    .list("steps", "Steps")
                    .child(Text::new("Read"))
                    .child(Text::new("Sign")),
            )
            .child(Inline::new().list("work", "Work").child(Text::new("Code")))
            .child(
                Grid::new("packages")
                    .list("Packages")
                    .child(Text::new("CSS")),
            )
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "List"), ["Packages", "Steps", "Work"]);
    assert_eq!(nodes(&mut cx, "ListItem").len(), 4);
}

#[gpui_kit::test]
fn the_grid_has_the_columns_that_fit(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .w(px(500.))
            .child(
                Grid::new("grid")
                    .columns(3)
                    .min_column_width(200.)
                    .gap(Gap::None)
                    .children(["a", "b", "c"].map(|id| Button::new(id, id))),
            )
            .into_any_element()
    });
    settle(&mut cx);
    act(&mut cx, |window, _| {
        let [a, b, c] = ["a", "b", "c"].map(|id| window.find(id).bounds());
        assert_eq!((a.size.width, b.size.width), (px(250.), px(250.)));
        assert_eq!((a.top(), a.left()), (b.top(), c.left()));
        assert_eq!(a.bottom(), c.top());
    });
}

#[gpui_kit::test]
fn a_narrow_split_hides_its_side(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let split = |id: &'static str| {
            Split::new(id, Text::new("Side").id("side"))
                .narrow_side(NarrowSide::Hidden)
                .child(Text::new("Content").id("content"))
        };
        div()
            .child(div().w(px(600.)).child(split("narrow")))
            .child(div().w(px(800.)).child(split("wide")))
            .into_any_element()
    });
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Label"), ["Content", "Content", "Side"]);
}

#[gpui_kit::test]
fn sections_and_the_shell_are_landmarks(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        AppShell::new("shell")
            .header("Header")
            .sidebar("Sidebar")
            .footer("Footer")
            .child(
                Section::new("projects")
                    .eyebrow("Work")
                    .title("Projects")
                    .description("Tools and libraries.")
                    .layout(SectionLayout::SideBySide),
            )
            .child(Separator::horizontal())
            .child(Separator::vertical().decorative(true))
            .into_any_element()
    });
    for role in ["Banner", "Complementary", "Main", "ContentInfo", "Splitter"] {
        assert_eq!(nodes(&mut cx, role).len(), 1, "{role}");
    }
    assert_eq!(labels(&mut cx, "Region"), ["Projects"]);
    assert_eq!(labels(&mut cx, "Heading"), ["Projects"]);
}

#[gpui_kit::test]
fn a_provider_changes_the_sizes_of_its_children(cx: &mut TestAppContext) {
    use cofob_design_system::{Density, DensityExt as _};
    let mut cx = show(cx, |_, _| {
        div()
            .child(
                ThemeProvider::new()
                    .density(Density::Comfortable)
                    .child(Button::new("provider", "Save")),
            )
            .child(Button::new("own", "Save").density(Density::Dense))
            .child(Button::new("default", "Save"))
            .into_any_element()
    });
    act(&mut cx, |window, _| {
        let height = |id: &'static str| f32::from(window.find(id).bounds().size.height);
        assert_eq!(
            [height("provider"), height("own"), height("default")],
            [40., 24., 32.]
        );
    });
}
