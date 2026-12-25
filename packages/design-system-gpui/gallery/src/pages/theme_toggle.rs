use cofob_design_system::{ColorMode, Icon, IconButton, Inline, Text, Theme, ThemeToggle};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, Subscription,
    Window,
};

use crate::{
    example::{example, page},
    icons,
};

struct ThemeTogglePage {
    last_choice: &'static str,
    _color_mode: Subscription,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|cx| {
        let page = cx.weak_entity();
        ThemeTogglePage {
            last_choice: "none",
            _color_mode: Theme::on_color_mode_change(cx, move |mode, cx| {
                page.update(cx, |page: &mut ThemeTogglePage, cx| {
                    page.last_choice = match mode {
                        ColorMode::System => "system",
                        ColorMode::Light => "light",
                        ColorMode::Dark => "dark",
                    };
                    cx.notify();
                })
                .ok();
            }),
        }
    })
    .into()
}

impl Render for ThemeTogglePage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let (next, label, icon) = if Theme::current(window, cx).dark {
            (ColorMode::Light, "Switch to light theme", icons::SUN)
        } else {
            (ColorMode::Dark, "Switch to dark theme", icons::MOON)
        };
        let icon_only = IconButton::new("icon-only", label)
            .icon(Icon::new(icon))
            .on_click(move |_, _, cx| Theme::set_color_mode(next, cx));
        let on_change = Inline::new()
            .child(ThemeToggle::new("on-change"))
            .child(Text::new(format!("Last choice: {}", self.last_choice)));

        page(window, cx)
            .child(example("Basic", ThemeToggle::new("basic")))
            .child(example(
                "Labels",
                ThemeToggle::new("labels").labels("System", "Light", "Dark"),
            ))
            .child(example(
                "Two themes",
                ThemeToggle::new("two").cycle([ColorMode::Light, ColorMode::Dark]),
            ))
            .child(example("Icon only", icon_only))
            .child(example("On change", on_change))
    }
}
