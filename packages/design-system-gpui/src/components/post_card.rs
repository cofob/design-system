//! The cards of posts and pages.

use std::rc::Rc;

use gpui::{
    AnyElement, App, ClickEvent, Div, ElementId, FontWeight, HighlightStyle, ImageSource,
    InteractiveElement as _, IntoElement, ObjectFit, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, StyledImage as _, StyledText,
    UnderlineStyle, Window, div, img, prelude::FluentBuilder as _, px, relative,
};

use crate::{
    components::{
        badge::pill,
        cover_link::CoverLink,
        highlight::matches,
        layout::with_width,
        link_item::{Follow, follow},
        tone::Tone,
    },
    theme::{Size, Theme, color, length},
    tokens::{FONT_WEIGHT_BOLD, FONT_WEIGHT_SEMIBOLD, FontSize},
};

/// The data of a [`PostCard`], a [`LatestPostCard`], and a [`SearchResultCard`].
#[derive(Clone)]
pub struct PostSummary {
    title: SharedString,
    href: Option<SharedString>,
    description: Option<SharedString>,
    published: Option<SharedString>,
    updated: Option<SharedString>,
    reading_time: Option<SharedString>,
    tags: Vec<SharedString>,
    image: Option<(ImageSource, SharedString)>,
}

impl PostSummary {
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            title: title.into(),
            href: None,
            description: None,
            published: None,
            updated: None,
            reading_time: None,
            tags: Vec::new(),
            image: None,
        }
    }

    /// The system opens this address, usually in the browser. For a page of the application, use `on_click` of the
    /// card.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The date as text, for example "19 July 2026".
    pub fn published(mut self, date: impl Into<SharedString>) -> Self {
        self.published = Some(date.into());
        self
    }

    /// The date of the last change as text.
    pub fn updated(mut self, date: impl Into<SharedString>) -> Self {
        self.updated = Some(date.into());
        self
    }

    /// For example "4 min read".
    pub fn reading_time(mut self, time: impl Into<SharedString>) -> Self {
        self.reading_time = Some(time.into());
        self
    }

    /// A [`LatestPostCard`] does not show them.
    pub fn tags<T: Into<SharedString>>(mut self, tags: impl IntoIterator<Item = T>) -> Self {
        self.tags = tags.into_iter().map(Into::into).collect();
        self
    }

    /// A [`SearchResultCard`] does not show it. Screen readers get `alt` only from a [`LatestPostCard`].
    pub fn image(mut self, image: impl Into<ImageSource>, alt: impl Into<SharedString>) -> Self {
        self.image = Some((image.into(), alt.into()));
        self
    }

    fn dates(&self) -> Vec<SharedString> {
        let named = |name: &str, date: &Option<SharedString>| {
            date.as_ref().map(|date| format!("{name} {date}").into())
        };
        [
            named("Published", &self.published),
            named("Updated", &self.updated),
            self.reading_time.clone(),
        ]
        .into_iter()
        .flatten()
        .collect()
    }

    /// Everything after the title, for screen readers.
    fn details(&self) -> SharedString {
        let mut details = self.dates();
        details.extend(self.description.clone());
        if !self.tags.is_empty() {
            details.push(self.tags.join(", ").into());
        }
        details.join(". ").into()
    }
}

macro_rules! card {
    ($name:ident) => {
        impl $name {
            pub fn new(id: impl Into<ElementId>, post: PostSummary) -> Self {
                Self(Card {
                    id: id.into(),
                    post,
                    heading_level: 2,
                    on_click: None,
                    extra: SharedString::default(),
                })
            }

            /// The level of the title for screen readers, from 2 to 4. The default is 2.
            pub fn heading_level(mut self, level: usize) -> Self {
                self.0.heading_level = level;
                self
            }

            pub fn on_click(
                mut self,
                handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
            ) -> Self {
                self.0.on_click = Some(Rc::new(handler));
                self
            }
        }
    };
}

/// A link to a post with a picture, dates, and tags.
#[derive(IntoElement)]
pub struct PostCard(Card);
card!(PostCard);

/// A link to the latest post.
#[derive(IntoElement)]
pub struct LatestPostCard(Card);
card!(LatestPostCard);

impl LatestPostCard {
    /// The text above the title. The default is "Latest post".
    pub fn eyebrow(mut self, eyebrow: impl Into<SharedString>) -> Self {
        self.0.extra = eyebrow.into();
        self
    }
}

/// A link to a page that a search found.
#[derive(IntoElement)]
pub struct SearchResultCard(Card);
card!(SearchResultCard);

impl SearchResultCard {
    /// Marks this text in the title, the description, and the tags.
    pub fn query(mut self, query: impl Into<SharedString>) -> Self {
        self.0.extra = query.into();
        self
    }
}

struct Card {
    id: ElementId,
    post: PostSummary,
    heading_level: usize,
    on_click: Option<Follow>,
    /// The text above the title, or the search.
    extra: SharedString,
}

/// How the title of a card looks.
struct Title {
    font: FontSize,
    line: f32,
    /// The thickness of the line below it in em.
    underline: f32,
    hovered: bool,
}

impl Card {
    /// The title, which gets a line while the pointer is on the card.
    fn title(
        &self,
        look: &Title,
        marks: Vec<(std::ops::Range<usize>, HighlightStyle)>,
        theme: &Theme,
        window: &Window,
    ) -> AnyElement {
        let palette = theme.palette;
        let size = theme.font_size(look.font, window);
        let mut title = div()
            .id((self.id.clone(), "title"))
            .role(Role::Heading)
            .aria_level(self.heading_level)
            .aria_label(self.post.title.clone())
            .text_color(color(palette.text_strong))
            .text_size(size)
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .line_height(relative(look.line))
            .child(StyledText::new(self.post.title.clone()).with_highlights(marks));
        title.text_style().underline = look.hovered.then(|| UnderlineStyle {
            thickness: px(look.underline * size.0 * f32::from(window.rem_size())),
            color: Some(color(palette.marker)),
            wavy: false,
        });
        title.into_any_element()
    }

    fn frame(&self, link: &CoverLink, radius: f32, window: &mut Window, cx: &mut App) -> Div {
        let follow = follow(self.post.href.clone(), self.on_click.clone());
        let name = self.post.title.clone();
        div()
            .relative()
            .w_full()
            .min_w_0()
            .rounded(length(radius))
            .child(
                div()
                    .id((self.id.clone(), "details"))
                    .role(Role::Group)
                    .aria_label(self.post.details())
                    .absolute()
                    .inset_0()
                    .child(link.render(self.id.clone(), name, radius, follow, window, cx)),
            )
    }
}

/// The dates in one line, with points between them.
fn dates(post: &PostSummary, theme: &Theme, window: &Window) -> Option<Div> {
    let dates = post.dates();
    (!dates.is_empty()).then(|| {
        div()
            .text_color(color(theme.palette.text_muted))
            .text_size(theme.font_size(theme.metrics.font_xs, window))
            .child(SharedString::from(dates.join("  ·  ")))
    })
}

fn picture(image: ImageSource, theme: &Theme) -> gpui::Img {
    img(image)
        .size_full()
        .min_h(length(192. * theme.metrics.density_scale))
        .object_fit(ObjectFit::Cover)
}

/// The space around the text: 4 % of the width, inside of the limits.
fn padding(width: f32, theme: &Theme) -> gpui::Rems {
    let metrics = theme.metrics;
    length((width * 0.04).clamp(metrics.space_4, metrics.space_6))
}

impl RenderOnce for PostCard {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let card = self.0;
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let link = CoverLink::new(&card.id, window, cx);
        let hovered = link.hovered(cx);
        let look = Title {
            font: metrics.font_2xl,
            line: metrics.line_height_snug,
            underline: 0.18,
            hovered,
        };
        let dates = card.post.dates();
        let content = div()
            .flex()
            .flex_col()
            .justify_center()
            .min_w_0()
            .gap(length(metrics.space_3))
            .when(!dates.is_empty(), |this| {
                this.child(
                    div()
                        .flex()
                        .flex_wrap()
                        .gap_x(length(metrics.space_2))
                        .gap_y(length(metrics.space_1))
                        .text_color(color(palette.text_muted))
                        .text_size(theme.font_size(metrics.font_sm, window))
                        .children(dates),
                )
            })
            .child(card.title(&look, Vec::new(), &theme, window))
            .children(card.post.description.clone().map(|description| {
                div()
                    .text_color(color(palette.text_muted))
                    .child(description)
            }))
            .when(!card.post.tags.is_empty(), |this| {
                this.child(tags(&card.post.tags, "", &theme, window))
            });
        let frame = card.frame(&link, metrics.radius_xl, window, cx);
        let image = card.post.image.clone();
        with_width(&card.id, window, cx, |width| {
            let columns = if image.is_some() && width >= 512. {
                2
            } else {
                1
            };
            // The border takes 2 pixels at each side.
            let inside = length(metrics.radius_xl - 2.);
            frame
                .grid()
                .grid_cols(columns)
                .border_2()
                .border_color(color(if hovered {
                    palette.border_strong
                } else {
                    palette.border
                }))
                .bg(color(if hovered {
                    palette.surface_muted
                } else {
                    palette.surface_raised
                }))
                .text_color(color(palette.text))
                .children(image.map(|(image, _)| {
                    let image = picture(image, &theme).rounded_tl(inside);
                    if columns == 2 {
                        image.rounded_bl(inside)
                    } else {
                        image.rounded_tr(inside)
                    }
                }))
                .child(content.p(padding(width, &theme)))
        })
    }
}

impl RenderOnce for LatestPostCard {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let card = self.0;
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let link = CoverLink::new(&card.id, window, cx);
        let hovered = link.hovered(cx);
        let look = Title {
            font: metrics.font_xl,
            line: metrics.line_height_snug,
            underline: 0.16,
            hovered,
        };
        let eyebrow = if card.extra.is_empty() {
            "Latest post"
        } else {
            &card.extra
        };
        let content = div()
            .flex()
            .flex_col()
            .min_w_0()
            .child(
                div()
                    .mb(length(metrics.space_2))
                    .text_color(color(palette.accent))
                    .text_size(theme.font_size(metrics.font_xs, window))
                    .font_weight(FontWeight(FONT_WEIGHT_BOLD))
                    .child(eyebrow.to_uppercase()),
            )
            .child(card.title(&look, Vec::new(), &theme, window))
            .children(card.post.description.clone().map(|description| {
                div()
                    .mt(length(metrics.space_2))
                    .overflow_hidden()
                    .line_clamp(3)
                    .text_ellipsis()
                    .text_color(color(palette.text_muted))
                    .text_size(theme.font_size(metrics.font_sm, window))
                    .child(description)
            }))
            .children(
                dates(&card.post, &theme, window).map(|dates| dates.mt(length(metrics.space_3))),
            )
            .child(div().flex_1())
            .child(
                div()
                    .pt(length(metrics.space_3))
                    .text_color(color(palette.accent))
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .child("Read article →"),
            );
        let frame = card.frame(&link, metrics.radius_lg, window, cx);
        let image = card.post.image.clone();
        with_width(&card.id, window, cx, |width| {
            let columns = if image.is_some() && width >= 576. {
                2
            } else {
                1
            };
            let inside = length(metrics.radius_lg - 1.);
            frame
                .grid()
                .grid_cols(columns)
                .border_1()
                .border_color(color(if hovered {
                    palette.border_strong
                } else {
                    palette.border
                }))
                .bg(color(if hovered {
                    palette.surface
                } else {
                    palette.surface_muted
                }))
                .text_color(color(palette.text))
                .child(content.p(padding(width, &theme)))
                .children(image.map(|(image, alt)| {
                    let image = picture(image, &theme).rounded_br(inside);
                    let image = if columns == 2 {
                        image.rounded_tr(inside)
                    } else {
                        image.rounded_bl(inside)
                    };
                    div()
                        .id((card.id.clone(), "image"))
                        .when(!alt.is_empty(), |this| {
                            this.role(Role::Image).aria_label(alt)
                        })
                        .min_w_0()
                        .when(columns == 1, |this| this.aspect_ratio(16. / 9.))
                        .child(image)
                }))
        })
    }
}

impl RenderOnce for SearchResultCard {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let card = self.0;
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let link = CoverLink::new(&card.id, window, cx);
        let hovered = link.hovered(cx);
        let look = Title {
            font: metrics.font_xl,
            line: metrics.line_height_snug,
            underline: 0.14,
            hovered,
        };
        let query = card.extra.clone();
        card.frame(&link, metrics.radius_lg, window, cx)
            .flex()
            .flex_col()
            .gap(length(metrics.space_2))
            .p(length(metrics.space_5))
            .border_1()
            .border_color(color(if hovered {
                palette.border_strong
            } else {
                palette.border
            }))
            .bg(color(if hovered {
                palette.surface
            } else {
                palette.surface_muted
            }))
            .text_color(color(palette.text))
            .children(dates(&card.post, &theme, window))
            .child(card.title(
                &look,
                marks(&card.post.title, &query, &theme),
                &theme,
                window,
            ))
            .children(card.post.description.as_ref().map(|description| {
                div()
                    .text_color(color(palette.text_muted))
                    .text_size(theme.font_size(metrics.font_sm, window))
                    .child(StyledText::new(description.clone()).with_highlights(marks(
                        description,
                        &query,
                        &theme,
                    )))
            }))
            .when(!card.post.tags.is_empty(), |this| {
                this.child(tags(&card.post.tags, &query, &theme, window))
            })
    }
}

/// The marks on the text that a person searched for.
fn marks(text: &str, query: &str, theme: &Theme) -> Vec<(std::ops::Range<usize>, HighlightStyle)> {
    let mark = HighlightStyle {
        color: Some(color(theme.palette.marker_contrast)),
        background_color: Some(color(theme.palette.marker)),
        ..Default::default()
    };
    matches(text, query.trim(), false)
        .into_iter()
        .map(|range| (range, mark))
        .collect()
}

fn tags(tags: &[SharedString], query: &str, theme: &Theme, window: &Window) -> Div {
    div()
        .flex()
        .flex_wrap()
        .gap(length(theme.metrics.space_1_5))
        .children(tags.iter().map(|tag| {
            pill(Tone::Neutral, Size::Md, theme, window)
                .py(length(theme.metrics.space_0_5))
                .child(StyledText::new(tag.clone()).with_highlights(marks(tag, query, theme)))
        }))
}
