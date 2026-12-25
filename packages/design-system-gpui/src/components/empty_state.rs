use gpui::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, TextAlign,
    Window, div, prelude::FluentBuilder as _,
};

use crate::{
    Icon,
    components::text_flow::{TextPart, line},
    scope,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// A message in place of content that does not exist yet.
#[derive(IntoElement)]
pub struct EmptyState {
    id: ElementId,
    title: SharedString,
    description: Option<TextPart>,
    icon: Option<Icon>,
    action: Option<AnyElement>,
    children: Vec<AnyElement>,
}

impl EmptyState {
    #[track_caller]
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            title: title.into(),
            description: None,
            icon: None,
            action: None,
            children: Vec::new(),
        }
    }

    pub fn description(mut self, description: impl Into<TextPart>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn icon(mut self, icon: Icon) -> Self {
        self.icon = Some(icon);
        self
    }

    /// A button below the text.
    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.action = Some(action.into_any_element());
        self
    }
}

impl ParentElement for EmptyState {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for EmptyState {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        // The frame of a table is already around the text.
        let framed = !scope::values().table;
        div()
            .id(self.id)
            .flex()
            .flex_col()
            .items_center()
            .w_full()
            .gap(length(metrics.space_3))
            .text_align(TextAlign::Center)
            .when(framed, |this| {
                this.px(length(metrics.space_6))
                    .py(length(metrics.space_10))
                    .border_1()
                    .border_dashed()
                    .border_color(color(palette.border_strong))
                    .rounded(length(metrics.radius_xl))
            })
            .children(self.icon)
            .child(
                div()
                    .id("title")
                    .role(Role::Heading)
                    .aria_level(2)
                    .aria_label(self.title.clone())
                    .max_w_full()
                    .text_size(theme.font_size(metrics.font_xl, window))
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .text_color(color(palette.text_strong))
                    .child(self.title),
            )
            .when_some(self.description, |this, description| {
                this.child(line(
                    "description",
                    div()
                        .max_w(length(544.))
                        .text_color(color(palette.text_muted)),
                    description,
                ))
            })
            .children(self.children)
            .children(self.action)
    }
}
