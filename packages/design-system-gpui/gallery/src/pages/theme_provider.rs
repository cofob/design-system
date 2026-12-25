use cofob_design_system::{
    Button, ButtonVariant, ColorMode, Density, DensityExt as _, Gap, Inline, Justify, Text, Theme,
    ThemeProvider, ThemeToggle,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = Inline::new()
        .justify(Justify::Between)
        .w_full()
        .child(Text::new("Appearance"))
        .child(ThemeToggle::new("appearance"));
    let controlled = Inline::new()
        .gap(Gap::Sm)
        .child(ThemeToggle::new("theme"))
        .child(
            Button::new("reset", "Reset theme")
                .variant(ButtonVariant::Secondary)
                .on_click(|_, _, cx| Theme::set_color_mode(ColorMode::System, cx)),
        );
    let density = Inline::new()
        .child(
            ThemeProvider::new()
                .density(Density::Comfortable)
                .child(Button::new("comfortable", "Comfortable")),
        )
        .child(Button::new("compact", "Compact").density(Density::Compact))
        .child(Button::new("dense", "Dense").density(Density::Dense));

    page(window, cx)
        .child(example("Basic", basic))
        .child(example("Controlled", controlled))
        .child(example("Density", density))
}
