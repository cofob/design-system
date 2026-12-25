use cofob_design_system::{Choice, RadioGroup, Swatch};
use gpui::{App, Div, ParentElement as _, Window, rgb};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let theme = |value: &'static str, name: &'static str, colors: [u32; 3]| {
        Choice::new(value, name).colors(colors.map(rgb))
    };
    let options = RadioGroup::new("keycaps", "Keycaps")
        .default_value("paper")
        .options([
            theme("paper", "Paper", [0xfafafa, 0xd4d4d8, 0xc2410c]),
            theme("night", "Night", [0x18181b, 0x3f3f46, 0x38bdf8]),
            theme("forest", "Forest", [0xdcfce7, 0x166534, 0xfacc15]),
        ]);

    page(window, cx)
        .child(example("Basic", Swatch::new([rgb(0x8b5a2b)], "Walnut")))
        .child(example("Options", options))
}
