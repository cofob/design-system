//! A panel next to an element, or at a point.

use gpui::{
    Anchor, Bounds, Deferred, Div, IntoElement, ParentElement as _, Pixels, Point, Styled as _,
    deferred, div, px, relative,
};
use gpui_kit::base::{Align, POPUP_PRIORITY, Positioner, layer_priority};

use crate::{
    components::tooltip::Side,
    scope::scoped,
    theme::{Theme, color, length, shadow},
    tokens::{SHADOW_MD_DARK, SHADOW_MD_LIGHT},
};

#[derive(Clone, Copy)]
pub(crate) enum Place {
    /// At a side of an element with this distance. It uses the other side if there is no space.
    Side(Bounds<Pixels>, Side, Pixels),
    Point(Point<Pixels>),
}

pub(crate) fn floating(place: Place, content: impl IntoElement) -> Deferred {
    let positioner = match place {
        Place::Side(bounds, side, gap) => Positioner::side(bounds)
            .placement(side.into())
            .align(Align::Start)
            .offset(gap),
        Place::Point(point) => Positioner::corner(Anchor::TopLeft, point),
    };
    deferred(
        positioner
            .margin(px(8.))
            .occlude()
            .child(scoped(content, |values| values.popup = true)),
    )
    .with_priority(layer_priority(POPUP_PRIORITY))
}

/// The frame of a popover and of a menu.
pub(crate) fn panel(theme: &Theme) -> Div {
    let (palette, metrics) = (theme.palette, theme.metrics);
    div()
        .border_1()
        .border_color(color(palette.border))
        .rounded(length(metrics.radius_lg))
        .bg(color(palette.surface_raised))
        .shadow(shadow(if theme.dark {
            SHADOW_MD_DARK
        } else {
            SHADOW_MD_LIGHT
        }))
        .text_color(color(palette.text))
        .text_size(length(metrics.font_md.large))
        .line_height(relative(metrics.line_height_normal))
}
