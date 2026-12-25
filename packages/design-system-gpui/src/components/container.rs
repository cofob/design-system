use gpui::{
    AnyElement, App, IntoElement, ParentElement as _, Refineable as _, RenderOnce, StyleRefinement,
    Styled as _, Window, div, prelude::FluentBuilder as _,
};

use crate::{
    components::{app_shell::AppShellWidth, children_and_styles},
    scope,
    theme::{ROOT_FONT_SIZE, Theme, length},
    tokens::{CONTENT_DEFAULT, CONTENT_NARROW, CONTENT_WIDE},
};

/// The largest width of a [`Container`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ContainerSize {
    Narrow,
    #[default]
    Default,
    Wide,
    Full,
}

/// Keeps content in the middle of the window and limits its width.
#[derive(IntoElement, Default)]
pub struct Container {
    size: ContainerSize,
    style: StyleRefinement,
    children: Vec<AnyElement>,
}

children_and_styles!(Container);

impl Container {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn size(mut self, size: ContainerSize) -> Self {
        self.size = size;
        self
    }
}

impl RenderOnce for Container {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let window_width = window.viewport_size().width / window.rem_size() * ROOT_FONT_SIZE;
        let width = match (self.size, scope::values().shell_width) {
            (ContainerSize::Full, _) => None,
            (ContainerSize::Narrow, _) => Some(CONTENT_NARROW),
            (_, AppShellWidth::Full) => Some(f32::INFINITY),
            (ContainerSize::Default, AppShellWidth::Default) => Some(CONTENT_DEFAULT),
            (ContainerSize::Wide, AppShellWidth::Default) => Some(CONTENT_WIDE),
            (ContainerSize::Default, AppShellWidth::Wide) => {
                Some((window_width * 0.75).clamp(1024., 1920.))
            }
            (ContainerSize::Wide, AppShellWidth::Wide) => {
                Some((window_width * 0.75).clamp(1280., 1920.))
            }
        };
        let mut content = div()
            .w_full()
            .min_w_0()
            .when_some(width.filter(|width| width.is_finite()), |this, width| {
                this.max_w(length(width))
            });
        content.style().refine(&self.style);
        div()
            .flex()
            .justify_center()
            .w_full()
            .when(width.is_some(), |this| this.px(length(metrics.space_4)))
            .child(content.children(self.children))
    }
}
