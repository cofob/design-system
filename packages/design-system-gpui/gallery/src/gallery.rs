use cofob_design_system::{
    Button, ButtonVariant, ColorMode, Density, ScrollArea, Size, Theme, color, length,
};
use gpui::{
    AnyView, Context, IntoElement, ParentElement as _, Render, ScrollHandle, Styled as _, Window,
    div,
};

use crate::pages::PAGES;

/// The list of pages, the theme switches, and one page.
pub struct Gallery {
    selected: usize,
    page: AnyView,
    scroll: ScrollHandle,
}

impl Gallery {
    pub fn new(selected: usize, window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            selected,
            page: (PAGES[selected].open)(window, cx),
            scroll: ScrollHandle::new(),
        }
    }

    fn select(&mut self, selected: usize, window: &mut Window, cx: &mut Context<Self>) {
        self.selected = selected;
        self.page = (PAGES[selected].open)(window, cx);
        self.scroll = ScrollHandle::new();
        cx.notify();
    }
}

fn choice(
    id: &'static str,
    label: &'static str,
    selected: bool,
    choose: impl Fn(&mut gpui::App) + 'static,
) -> Button {
    Button::new(id, label)
        .size(Size::Sm)
        .variant(if selected {
            ButtonVariant::Primary
        } else {
            ButtonVariant::Secondary
        })
        .on_click(move |_, _, cx| choose(cx))
}

impl Render for Gallery {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let pages = PAGES.iter().enumerate().map(|(index, page)| {
            Button::new(page.id, page.title)
                .full_width(true)
                .variant(if index == self.selected {
                    ButtonVariant::Secondary
                } else {
                    ButtonVariant::Ghost
                })
                .on_click(
                    cx.listener(move |gallery, _, window, cx| gallery.select(index, window, cx)),
                )
        });
        let color_modes = [
            ("light", "Light", ColorMode::Light),
            ("dark", "Dark", ColorMode::Dark),
            ("system", "System", ColorMode::System),
        ]
        .map(|(id, label, mode)| {
            choice(id, label, Theme::color_mode(cx) == mode, move |cx| {
                Theme::set_color_mode(mode, cx)
            })
        });
        let densities = [
            ("comfortable", "Comfortable", Density::Comfortable),
            ("compact", "Compact", Density::Compact),
            ("dense", "Dense", Density::Dense),
        ]
        .map(|(id, label, density)| {
            choice(id, label, Theme::density(cx) == density, move |cx| {
                Theme::set_density(density, cx)
            })
        });
        let group = || div().flex().gap(length(metrics.space_1));

        div()
            .flex()
            .size_full()
            .child(
                div()
                    .flex()
                    .flex_col()
                    .flex_none()
                    .w(length(200.))
                    .gap(length(metrics.space_1))
                    .p(length(metrics.space_3))
                    .border_r_1()
                    .border_color(color(palette.border))
                    .bg(color(palette.surface))
                    .children(pages),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .flex_1()
                    .min_w_0()
                    .child(
                        div()
                            .flex()
                            .flex_none()
                            .justify_end()
                            .gap(length(metrics.space_6))
                            .p(length(metrics.space_3))
                            .border_b_1()
                            .border_color(color(palette.border))
                            .child(group().children(color_modes))
                            .child(group().children(densities)),
                    )
                    .child(
                        div().flex_1().min_h_0().child(
                            ScrollArea::new("page")
                                .track_scroll(&self.scroll)
                                .child(div().p(length(metrics.space_6)).child(self.page.clone())),
                        ),
                    ),
            )
    }
}
