use gpui::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px, relative,
};

use crate::{
    components::scroll_area::ScrollArea,
    scope::scoped,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The space around the content of a [`Panel`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum PanelPadding {
    None,
    #[default]
    Md,
}

/// Fills its parent. The bar and the footer stay visible while the content scrolls.
#[derive(IntoElement)]
pub struct Panel {
    id: ElementId,
    label: Option<SharedString>,
    title: Option<SharedString>,
    heading_level: usize,
    description: Option<SharedString>,
    leading: Option<AnyElement>,
    toolbar: Vec<AnyElement>,
    actions: Vec<AnyElement>,
    footer: Option<AnyElement>,
    padding: PanelPadding,
    scrollable: bool,
    children: Vec<AnyElement>,
}

impl Panel {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: None,
            title: None,
            heading_level: 2,
            description: None,
            leading: None,
            toolbar: Vec::new(),
            actions: Vec::new(),
            footer: None,
            padding: PanelPadding::default(),
            scrollable: true,
            children: Vec::new(),
        }
    }

    /// The name for screen readers of a panel without a title.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The heading in the bar. It is also the name of the panel.
    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    /// The default is 2.
    pub fn heading_level(mut self, level: usize) -> Self {
        self.heading_level = level;
        self
    }

    /// A second line below the title, such as a state.
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// An element before the title, such as an avatar or a button that goes back.
    pub fn leading(mut self, leading: impl IntoElement) -> Self {
        self.leading = Some(leading.into_any_element());
        self
    }

    /// Adds a control in the bar after the title, such as a search field.
    pub fn toolbar(mut self, control: impl IntoElement) -> Self {
        self.toolbar.push(control.into_any_element());
        self
    }

    /// Adds a button at the end of the bar.
    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.actions.push(action.into_any_element());
        self
    }

    /// An element below the part that scrolls, such as a [`crate::StatusBar`] or an input.
    pub fn footer(mut self, footer: impl IntoElement) -> Self {
        self.footer = Some(footer.into_any_element());
        self
    }

    pub fn padding(mut self, padding: PanelPadding) -> Self {
        self.padding = padding;
        self
    }

    /// Turn it off if the content scrolls itself. The content then has the height of the panel.
    pub fn scrollable(mut self, scrollable: bool) -> Self {
        self.scrollable = scrollable;
        self
    }
}

impl ParentElement for Panel {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Panel {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let has_bar = self.title.is_some()
            || self.description.is_some()
            || self.leading.is_some()
            || !self.toolbar.is_empty()
            || !self.actions.is_empty();
        let name = self.label.or_else(|| self.title.clone());
        let two_lines = self.description.is_some();
        let title = self.title.map(|title| {
            div()
                .id("title")
                .role(Role::Heading)
                .aria_level(self.heading_level)
                .aria_label(title.clone())
                .px(length(metrics.space_1))
                .text_size(theme.font_size(
                    if two_lines {
                        metrics.font_md
                    } else {
                        metrics.font_sm
                    },
                    window,
                ))
                .line_height(relative(metrics.line_height_snug))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .text_color(color(palette.text_strong))
                .truncate()
                .child(title)
        });
        let description = self.description.map(|description| {
            div()
                .px(length(metrics.space_1))
                .text_size(theme.font_size(metrics.font_xs, window))
                .line_height(relative(metrics.line_height_snug))
                .text_color(color(palette.text_muted))
                .truncate()
                .child(gpui::Text::new("description".into(), description))
        });
        let small_gap = length(metrics.space_1);
        let titled = title.is_some() || description.is_some();
        let bar = has_bar.then(|| {
            div()
                .flex()
                .flex_none()
                .items_center()
                .min_h(length(
                    metrics.control_height_sm + 2. * metrics.space_2 + 1.,
                ))
                .gap(length(metrics.space_2))
                .p(length(metrics.space_2))
                .border_b_1()
                .border_color(color(palette.border))
                .children(self.leading.map(|leading| div().flex_none().child(leading)))
                .when(titled, |this| {
                    this.child(
                        div()
                            .min_w_0()
                            .when(two_lines, |this| this.my(length(-metrics.space_1)))
                            .children(title)
                            .children(description),
                    )
                })
                .when(!self.toolbar.is_empty(), |this| {
                    this.child(
                        div()
                            .flex()
                            .flex_1()
                            .flex_wrap()
                            .items_center()
                            .min_w_0()
                            .gap(length(metrics.space_2))
                            .children(self.toolbar),
                    )
                })
                .when(!self.actions.is_empty(), |this| {
                    this.child(
                        div()
                            .flex()
                            .flex_none()
                            .items_center()
                            .ml_auto()
                            .gap(small_gap)
                            .children(self.actions),
                    )
                })
        });
        let padding = match self.padding {
            PanelPadding::None => 0.,
            PanelPadding::Md => metrics.space_3,
        };
        let content = div()
            .w_full()
            .when(!self.scrollable, |this| this.flex().flex_col().h_full())
            .p(length(padding))
            .children(self.children);
        let content = scoped(content, move |values| values.panel_body = padding == 0.);
        let body = div().relative().flex_1().min_h_0().w_full();
        let body = if self.scrollable {
            body.child(
                ScrollArea::new((self.id.clone(), "body"))
                    .keyboard(name.clone())
                    .child(content),
            )
        } else {
            body.child(content)
        };
        div()
            .id(self.id)
            .when_some(name, |this, name| this.role(Role::Group).aria_label(name))
            .flex()
            .flex_col()
            .size_full()
            .min_w_0()
            .min_h(px(0.))
            .bg(color(palette.surface))
            .children(bar)
            .child(body)
            .children(self.footer.map(|footer| {
                div()
                    .flex_none()
                    .p(length(metrics.space_2))
                    .border_t_1()
                    .border_color(color(palette.border))
                    .child(scoped(footer, |values| values.panel_footer = true))
            }))
    }
}
