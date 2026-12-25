use cofob_design_system::{ColorMode, Density, SegmentedControl, Size, Theme};
use gpui::App;

const COLOR_MODES: [(&str, &str, ColorMode); 3] = [
    ("light", "Light", ColorMode::Light),
    ("dark", "Dark", ColorMode::Dark),
    ("system", "System", ColorMode::System),
];
const DENSITIES: [(&str, &str, Density); 3] = [
    ("comfortable", "Comfortable", Density::Comfortable),
    ("compact", "Compact", Density::Compact),
    ("dense", "Dense", Density::Dense),
];

fn control<T: Copy + PartialEq>(
    id: &'static str,
    label: &'static str,
    choices: &'static [(&'static str, &'static str, T); 3],
    current: T,
    change: fn(T, &mut App),
) -> SegmentedControl {
    let value = choices.iter().find(|choice| choice.2 == current);
    SegmentedControl::new(id, label)
        .label_hidden(true)
        .size(Size::Sm)
        .options(choices.map(|(id, label, _)| (id, label)))
        .value(value.map_or("", |choice| choice.0))
        .on_value_change(move |value, _, cx| {
            if let Some(choice) = choices.iter().find(|choice| *value == *choice.0) {
                change(choice.2, cx);
            }
        })
}

pub fn color_mode_control(id: &'static str, cx: &App) -> SegmentedControl {
    control(
        id,
        "Theme",
        &COLOR_MODES,
        Theme::color_mode(cx),
        |mode, cx| {
            Theme::set_color_mode(mode, cx);
        },
    )
}

pub fn density_control(id: &'static str, cx: &App) -> SegmentedControl {
    control(
        id,
        "Density",
        &DENSITIES,
        Theme::density(cx),
        |density, cx| {
            Theme::set_density(density, cx);
        },
    )
}
