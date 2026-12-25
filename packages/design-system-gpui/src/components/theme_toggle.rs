use gpui::{App, ElementId, IntoElement, RenderOnce, SharedString, Window};

use crate::{
    Button, ButtonVariant, Icon, icons,
    theme::{ColorMode, ROOT_FONT_SIZE, Size, Theme},
};

/// Button that changes the color mode of the application.
#[derive(IntoElement)]
pub struct ThemeToggle {
    id: ElementId,
    cycle: Vec<ColorMode>,
    system_label: SharedString,
    light_label: SharedString,
    dark_label: SharedString,
}

impl ThemeToggle {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            cycle: vec![ColorMode::System, ColorMode::Light, ColorMode::Dark],
            system_label: "System theme".into(),
            light_label: "Light theme".into(),
            dark_label: "Dark theme".into(),
        }
    }

    /// The order of the color modes. The default is system, light, dark.
    pub fn cycle(mut self, cycle: impl IntoIterator<Item = ColorMode>) -> Self {
        self.cycle = cycle.into_iter().collect();
        self
    }

    /// The names of the color modes.
    pub fn labels(
        mut self,
        system: impl Into<SharedString>,
        light: impl Into<SharedString>,
        dark: impl Into<SharedString>,
    ) -> Self {
        self.system_label = system.into();
        self.light_label = light.into();
        self.dark_label = dark.into();
        self
    }
}

impl RenderOnce for ThemeToggle {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let mode = Theme::color_mode(cx);
        let resolved = if theme.dark {
            ColorMode::Dark
        } else {
            ColorMode::Light
        };
        let next = match self.cycle.iter().position(|option| *option == mode) {
            Some(index) => Some(self.cycle[(index + 1) % self.cycle.len()]),
            // A color mode that is not in the cycle must still lead to a visible change.
            None => self
                .cycle
                .iter()
                .find(|option| **option != resolved)
                .or(self.cycle.first())
                .copied(),
        }
        .unwrap_or_default();
        let label = |mode| match mode {
            ColorMode::System => self.system_label.clone(),
            ColorMode::Light => self.light_label.clone(),
            ColorMode::Dark => self.dark_label.clone(),
        };
        let icon = match mode {
            ColorMode::System => icons::HALF_CIRCLE,
            ColorMode::Light => icons::SUN,
            ColorMode::Dark => icons::MOON,
        };
        let mut button = Button::new(self.id, label(mode))
            .variant(ButtonVariant::Secondary)
            .accessibility_label(format!("{}. Switch to {}.", label(mode), label(next)))
            .start_icon(Icon::new(icon).size(theme.control_font_size(Size::Md).0 * ROOT_FONT_SIZE))
            .on_click(move |_, _, cx| Theme::set_color_mode(next, cx));
        button.look.padding = Some(theme.metrics.space_3);
        button
    }
}
