use gpui::{
    AbsoluteLength, AnyElement, App, ClickEvent, CursorStyle, ElementId, ImageSource,
    InteractiveElement as _, IntoElement, ObjectFit, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, StyledImage as _, Window, div, img,
    prelude::FluentBuilder as _, px,
};
use std::rc::Rc;

use crate::{
    components::{
        layout::with_width,
        link_item::{Follow, follow},
        modal::keyed_focus,
        text_flow::{TextPart, line},
    },
    focus_ring::focus_visible,
    theme::{Theme, color, length},
};

/// How a [`MediaGrid`] shows its pictures.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum MediaGridVariant {
    /// Whole pictures in one or two columns.
    #[default]
    Fit,
    /// Equal squares that cut the edges of the pictures.
    Tiles,
}

/// A picture in a [`MediaGrid`] or a [`crate::Lightbox`].
#[derive(Clone)]
pub struct MediaItem {
    pub(crate) image: ImageSource,
    pub(crate) alt: SharedString,
    pub(crate) caption: Option<SharedString>,
    pub(crate) full_image: Option<ImageSource>,
    aspect_ratio: f32,
    href: Option<SharedString>,
    pub(crate) on_click: Option<Follow>,
}

impl MediaItem {
    /// `alt` describes the picture for screen readers. An empty text hides it from them.
    pub fn new(image: impl Into<ImageSource>, alt: impl Into<SharedString>) -> Self {
        Self {
            image: image.into(),
            alt: alt.into(),
            caption: None,
            full_image: None,
            aspect_ratio: 16. / 9.,
            href: None,
            on_click: None,
        }
    }

    pub fn caption(mut self, caption: impl Into<SharedString>) -> Self {
        self.caption = Some(caption.into());
        self
    }

    /// The large picture that a [`crate::Lightbox`] shows. The default is the picture of the grid.
    pub fn full_image(mut self, image: impl Into<ImageSource>) -> Self {
        self.full_image = Some(image.into());
        self
    }

    /// The width divided by the height. The default is 16 / 9.
    pub fn aspect_ratio(mut self, ratio: f32) -> Self {
        self.aspect_ratio = ratio;
        self
    }

    /// Makes the picture a link. A [`crate::Lightbox`] ignores it.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    /// Makes the picture a link. A [`crate::Lightbox`] ignores it.
    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }
}

/// Pictures and other media in columns.
#[derive(IntoElement)]
pub struct MediaGrid {
    id: ElementId,
    variant: MediaGridVariant,
    tile_size: Option<AbsoluteLength>,
    items: Vec<Item>,
}

enum Item {
    Picture(Box<MediaItem>),
    Element(AnyElement),
}

impl MediaGrid {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            variant: MediaGridVariant::default(),
            tile_size: None,
            items: Vec::new(),
        }
    }

    pub fn variant(mut self, variant: MediaGridVariant) -> Self {
        self.variant = variant;
        self
    }

    /// The smallest side of a tile. The default is 112 pixels.
    pub fn tile_size(mut self, size: impl Into<AbsoluteLength>) -> Self {
        self.tile_size = Some(size.into());
        self
    }

    pub fn item(mut self, item: MediaItem) -> Self {
        self.items.push(Item::Picture(Box::new(item)));
        self
    }

    pub fn items(mut self, items: impl IntoIterator<Item = MediaItem>) -> Self {
        for item in items {
            self = self.item(item);
        }
        self
    }

    /// Another element, such as a [`crate::Figure`] or a video.
    pub fn child(mut self, element: impl IntoElement) -> Self {
        self.items.push(Item::Element(element.into_any_element()));
        self
    }
}

impl RenderOnce for MediaGrid {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let tiles = self.variant == MediaGridVariant::Tiles;
        let tile = self.tile_size.map_or(112., |size| {
            size.to_pixels(window.rem_size()) / length(1.).to_pixels(window.rem_size())
        });
        let count = self.items.len();
        let id = self.id.clone();
        let children: Vec<_> = self
            .items
            .into_iter()
            .enumerate()
            .map(|(index, item)| {
                let cell = div()
                    .id(index)
                    .role(Role::ListItem)
                    .aria_position_in_set(index + 1)
                    .aria_size_of_set(count)
                    .min_w_0();
                cell.child(match item {
                    Item::Picture(item) => {
                        let id = (id.clone(), index.to_string()).into();
                        picture(id, *item, tiles, window, cx)
                    }
                    Item::Element(element) => element,
                })
            })
            .collect();
        with_width(&self.id, window, cx, |width| {
            let (columns, gap) = if tiles {
                let gap = metrics.space_1;
                (((width + gap) / (tile + gap)).floor().max(1.) as u16, gap)
            } else {
                (if width < 480. { 1 } else { 2 }, metrics.space_2)
            };
            div()
                .grid()
                .grid_cols(columns)
                .items_start()
                .w_full()
                .min_w_0()
                .gap(length(gap))
                .children(children)
        })
        .id(self.id)
        .role(Role::List)
    }
}

/// The largest height of a picture that is not a tile, in pixels.
const MAX_HEIGHT: f32 = 416.;

fn picture(
    id: ElementId,
    item: MediaItem,
    tile: bool,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let radius = if tile {
        metrics.radius_md
    } else {
        metrics.radius_lg
    };
    let border = if tile { 0. } else { 1. };
    let inside = length(radius - border);
    let has_caption = item.caption.is_some();
    let image = div()
        .id("picture")
        .when(!item.alt.is_empty(), |this| {
            this.role(Role::Image).aria_label(item.alt.clone())
        })
        .relative()
        .w_full()
        .aspect_ratio(if tile { 1. } else { item.aspect_ratio })
        .when(!tile, |this| {
            this.max_h(length(MAX_HEIGHT * metrics.density_scale))
        })
        .child(
            img(item.image)
                .absolute()
                .inset_0()
                .size_full()
                .rounded_t(inside)
                .when(!has_caption, |this| this.rounded(inside))
                .object_fit(if tile {
                    ObjectFit::Cover
                } else {
                    ObjectFit::Contain
                }),
        );
    let is_link = item.href.is_some() || item.on_click.is_some();
    let image = if is_link {
        let follow = follow(item.href, item.on_click);
        link(id, item.alt, image, radius - border, follow, window, cx)
    } else {
        image.into_any_element()
    };
    div()
        .w_full()
        .min_w_0()
        .rounded(length(radius))
        .when(!tile, |this| {
            this.border_1()
                .border_color(color(palette.border))
                .bg(color(palette.surface_muted))
        })
        .child(image)
        .children(item.caption.map(|caption| {
            line(
                "caption",
                div().w_full().text_center().px(length(metrics.space_1)),
                TextPart::from(caption),
            )
        }))
        .into_any_element()
}

/// A link around a picture. The ring is on the picture, because the grid has no space for it.
pub(crate) fn link(
    id: ElementId,
    name: SharedString,
    content: impl IntoElement,
    radius: f32,
    follow: Follow,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let focus = keyed_focus(&id, "focus", window, cx).tab_stop(true);
    let ring = focus_visible(&focus, window);
    div()
        .id(id)
        .role(Role::Link)
        .aria_label(name)
        .relative()
        .w_full()
        .min_w_0()
        .track_focus(&focus)
        .cursor(CursorStyle::PointingHand)
        .on_click(move |event, window, cx| follow(event, window, cx))
        .child(content)
        .when(ring, |this| {
            this.child(
                div()
                    .absolute()
                    .inset_0()
                    .border(px(theme.metrics.focus_width))
                    .border_color(color(theme.palette.focus))
                    .rounded(length(radius)),
            )
        })
        .into_any_element()
}
