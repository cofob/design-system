use std::rc::Rc;

use gpui::{
    App, ClickEvent, ElementId, FontWeight, ImageSource, IntoElement, ObjectFit,
    ParentElement as _, RenderOnce, SharedString, Styled as _, StyledImage as _, UnderlineStyle,
    Window, div, img, prelude::FluentBuilder as _, px, relative,
};

use crate::{
    components::{
        cover_link::CoverLink,
        link_item::{Follow, follow},
    },
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// Title, text, and picture of a linked page.
#[derive(IntoElement)]
pub struct LinkPreview {
    id: ElementId,
    title: SharedString,
    href: Option<SharedString>,
    description: Option<SharedString>,
    site: Option<SharedString>,
    image: Option<ImageSource>,
    external: bool,
    on_click: Option<Follow>,
}

impl LinkPreview {
    pub fn new(id: impl Into<ElementId>, title: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            href: None,
            description: None,
            site: None,
            image: None,
            external: false,
            on_click: None,
        }
    }

    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Name of the site.
    pub fn site(mut self, site: impl Into<SharedString>) -> Self {
        self.site = Some(site.into());
        self
    }

    pub fn image(mut self, image: impl Into<ImageSource>) -> Self {
        self.image = Some(image.into());
        self
    }

    /// Tells screen readers that the link opens in the browser.
    pub fn external(mut self, external: bool) -> Self {
        self.external = external;
        self
    }

    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for LinkPreview {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let link = CoverLink::new(&self.id, window, cx);
        let hovered = link.hovered(cx);
        let mut name = self.title.to_string();
        for part in [&self.description, &self.site].into_iter().flatten() {
            name = format!("{name}, {part}");
        }
        if self.external {
            name = format!("{name} (opens in the browser)");
        }
        let cover = link.render(
            self.id,
            name.into(),
            metrics.radius_lg,
            follow(self.href, self.on_click),
            window,
            cx,
        );
        let strong = color(palette.text_strong);
        let mut title = div()
            .text_color(strong)
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .child(self.title);
        title.text_style().underline = hovered.then_some(UnderlineStyle {
            thickness: px(1.),
            color: Some(strong),
            wavy: false,
        });
        let inside = length(metrics.radius_lg) - length(1.);
        div()
            .relative()
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .max_w(length(448.))
            .border_1()
            .border_color(color(if hovered {
                palette.border_strong
            } else {
                palette.border
            }))
            .rounded(length(metrics.radius_lg))
            .bg(color(palette.surface))
            .text_color(color(palette.text))
            .when_some(self.image, |this, image| {
                this.child(
                    div()
                        .relative()
                        .w_full()
                        .aspect_ratio(2.)
                        .rounded_t(inside)
                        .bg(color(palette.surface_muted))
                        .child(
                            img(image)
                                .absolute()
                                .inset_0()
                                .size_full()
                                .rounded_t(inside)
                                .object_fit(ObjectFit::Cover),
                        ),
                )
            })
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(length(metrics.space_0_5))
                    .px(length(metrics.space_3))
                    .py(length(metrics.space_2))
                    .text_size(theme.font_size(metrics.font_sm, window))
                    .line_height(relative(metrics.line_height_snug))
                    .child(title)
                    .children(self.description.map(|description| {
                        div()
                            .overflow_hidden()
                            .line_clamp(2)
                            .text_ellipsis()
                            .child(description)
                    }))
                    .children(self.site.map(|site| {
                        div()
                            .text_color(color(palette.text_muted))
                            .text_size(theme.font_size(metrics.font_xs, window))
                            .child(site)
                    })),
            )
            .child(cover)
    }
}
