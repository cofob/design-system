use gpui::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, Refineable as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, StyleRefinement, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    Heading, HeadingSize, Text, TextTone,
    components::{children_and_styles, layout::with_width},
    theme::{Size, Theme, color, length},
    tokens::FONT_WEIGHT_BOLD,
};

/// The background of a [`Section`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SectionSurface {
    #[default]
    Canvas,
    Subtle,
    Accent,
}

/// The place of the title of a [`Section`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SectionLayout {
    #[default]
    Stacked,
    /// Next to the content when there is space.
    SideBySide,
}

/// A part of a page.
#[derive(IntoElement)]
pub struct Section {
    id: ElementId,
    eyebrow: Option<SharedString>,
    title: Option<SharedString>,
    title_size: HeadingSize,
    description: Option<SharedString>,
    accessibility_label: Option<SharedString>,
    layout: SectionLayout,
    spacing: Option<Size>,
    surface: SectionSurface,
    style: StyleRefinement,
    children: Vec<AnyElement>,
}

children_and_styles!(Section);

impl Section {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            eyebrow: None,
            title: None,
            title_size: HeadingSize::Xl,
            description: None,
            accessibility_label: None,
            layout: SectionLayout::default(),
            spacing: None,
            surface: SectionSurface::default(),
            style: StyleRefinement::default(),
            children: Vec::new(),
        }
    }

    /// Small text above the title.
    pub fn eyebrow(mut self, eyebrow: impl Into<SharedString>) -> Self {
        self.eyebrow = Some(eyebrow.into());
        self
    }

    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    pub fn title_size(mut self, size: HeadingSize) -> Self {
        self.title_size = size;
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The name for screen readers. The default is the title.
    pub fn accessibility_label(mut self, label: impl Into<SharedString>) -> Self {
        self.accessibility_label = Some(label.into());
        self
    }

    pub fn layout(mut self, layout: SectionLayout) -> Self {
        self.layout = layout;
        self
    }

    /// The space above and below. Without it, the parent sets the space.
    pub fn spacing(mut self, spacing: Size) -> Self {
        self.spacing = Some(spacing);
        self
    }

    pub fn surface(mut self, surface: SectionSurface) -> Self {
        self.surface = surface;
        self
    }
}

impl RenderOnce for Section {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let wide_window = window.viewport_size().width / window.rem_size() >= 64.0625;
        let spacing = self.spacing.map_or(0., |spacing| match spacing {
            Size::Sm => metrics.space_6,
            Size::Lg if wide_window => metrics.space_16,
            Size::Md | Size::Lg => metrics.space_10,
        });
        let has_header =
            self.eyebrow.is_some() || self.title.is_some() || self.description.is_some();
        let name = self.accessibility_label.or(self.title.clone());
        let title_size = self.title_size;
        let header = has_header.then(|| {
            div()
                .flex()
                .flex_col()
                .gap(length(metrics.space_2))
                .when_some(self.eyebrow, |this, eyebrow| {
                    this.child(
                        div()
                            .id("eyebrow")
                            .role(Role::Label)
                            .aria_value(eyebrow.clone())
                            .text_size(theme.font_size(metrics.font_xs, window))
                            .font_weight(FontWeight(FONT_WEIGHT_BOLD))
                            .text_color(color(palette.accent))
                            .child(SharedString::from(eyebrow.to_uppercase())),
                    )
                })
                .when_some(self.title, |this, title| {
                    this.child(Heading::new(title).size(title_size))
                })
                .when_some(self.description, |this, description| {
                    this.child(
                        Text::new(description)
                            .tone(TextTone::Muted)
                            .max_w(length(38. * metrics.font_md.large)),
                    )
                })
        });
        let children = self.children;
        let mut section = if self.layout == SectionLayout::SideBySide {
            with_width(&self.id, window, cx, |width| {
                let content = div().flex_1().min_w_0().children(children);
                if width >= 704. {
                    div()
                        .flex()
                        .gap(length(metrics.space_8))
                        .children(header.map(|header| {
                            header
                                .flex_none()
                                .w(length((width * 0.25).clamp(192., 352.)))
                        }))
                        .child(content)
                } else {
                    div()
                        .children(header.map(|header| header.mb(length(metrics.space_4))))
                        .child(content)
                }
            })
        } else {
            div()
                .children(header.map(|header| header.mb(length(metrics.space_4))))
                .children(children)
        };
        section = section.my(length(spacing));
        section = match self.surface {
            SectionSurface::Canvas => section,
            SectionSurface::Subtle => section.bg(color(palette.surface_muted)),
            SectionSurface::Accent => section.bg(color(palette.accent_soft)),
        };
        if self.surface != SectionSurface::Canvas {
            section = section
                .rounded(length(metrics.radius_xl))
                .p(length(metrics.space_6));
        }
        section.style().refine(&self.style);
        section
            .id(self.id)
            .when_some(name, |this, name| this.role(Role::Region).aria_label(name))
    }
}
