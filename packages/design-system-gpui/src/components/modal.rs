//! The layer of a dialog, a drawer, and a command palette.

use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, AnyElement, App, ClickEvent, CursorStyle, Div, ElementId, Entity,
    FocusHandle, FontWeight, InteractiveElement as _, IntoElement, NoAction, ParentElement as _,
    Role, SharedString, StatefulInteractiveElement as _, Styled as _, WeakEntity, Window, div,
    prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base::{self, Easing};

use crate::{
    components::{open_state::OpenState, scroll_area::ScrollArea},
    focus_ring::{focus_ring, focus_visible},
    scope::scoped,
    theme::{Theme, color, length, shadow},
    tokens::{
        DURATION_SLOW, EASE_EMPHASIZED, FONT_WEIGHT_SEMIBOLD, SHADOW_LG_DARK, SHADOW_LG_LIGHT,
    },
    window::Surface,
};

/// Enter belongs to the focused control here, and not to the dialog.
pub(crate) const PANEL_CONTEXT: &str = "CofobPanel";

pub(crate) fn init(cx: &mut App) {
    cx.bind_keys([gpui::KeyBinding::new(
        "enter",
        NoAction,
        Some(PANEL_CONTEXT),
    )]);
}

/// The open dialogs of a window. The last one is at the top.
#[derive(Default)]
pub(crate) struct Modals(Vec<WeakEntity<OpenState>>);

impl Modals {
    /// The place of a dialog and whether it is at the top.
    fn place(&mut self, state: &Entity<OpenState>, cx: &App) -> (usize, bool) {
        self.0.retain(|modal| {
            modal
                .upgrade()
                .is_some_and(|modal| modal == *state || modal.read(cx).is_open())
        });
        let state = state.downgrade();
        let index = self.0.iter().position(|modal| *modal == state);
        let index = index.unwrap_or_else(|| {
            self.0.push(state);
            self.0.len() - 1
        });
        (index, index + 1 == self.0.len())
    }
}

fn modals(window: &Window, cx: &App) -> Option<Entity<Modals>> {
    let surface = base::Root::read(window, cx).plugin::<Surface>()?;
    Some(surface.read(cx).modals.clone())
}

pub(crate) fn any_modal(window: &Window, cx: &App) -> bool {
    modals(window, cx).is_some_and(|modals| {
        let mut open = modals.read(cx).0.iter().filter_map(WeakEntity::upgrade);
        open.any(|modal| modal.read(cx).is_open())
    })
}

/// Closes the dialog, the drawer, or the command palette at the top. Give it to a button in a dialog.
pub fn close_dialog(_: &ClickEvent, window: &mut Window, cx: &mut App) {
    let top = modals(window, cx).and_then(|modals| {
        let open = modals.read(cx).0.iter().rev();
        open.filter_map(WeakEntity::upgrade)
            .find(|modal| modal.read(cx).is_open())
    });
    if let Some(top) = top {
        OpenState::dismiss(&top, window, cx);
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum ModalPlace {
    Center,
    /// Near the top of the window.
    Top,
    /// All of a small window.
    Full,
    Left,
    Right,
    Above,
    Below,
}

pub(crate) struct Modal {
    pub(crate) id: ElementId,
    pub(crate) label: SharedString,
    pub(crate) description: Option<SharedString>,
    pub(crate) state: Entity<OpenState>,
    pub(crate) place: ModalPlace,
    /// The largest width and height in pixels.
    pub(crate) size: (f32, f32),
    /// Asks for a decision, so a click outside does not close it.
    pub(crate) alert: bool,
}

/// The layer with the panel. The panel gets its size, its frame, and its place here.
pub(crate) fn modal(
    modal: Modal,
    content: impl IntoElement,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let rem = window.rem_size();
    let viewport = window.viewport_size();
    let place = modal.place;
    let (layer, topmost) = modals(window, cx).map_or((0, true), |modals| {
        modals.update(cx, |modals, cx| modals.place(&modal.state, cx))
    });

    let margin = length(32.).to_pixels(rem);
    let (width, height) = (
        length(modal.size.0).to_pixels(rem),
        length(modal.size.1).to_pixels(rem),
    );
    let focus = modal.state.read(cx).focus.clone();
    let panel = div()
        .id((modal.id.clone(), "panel"))
        .key_context(PANEL_CONTEXT)
        .track_focus(&focus)
        .tab_stop(false)
        .occlude()
        .flex()
        .flex_col()
        .overflow_hidden()
        .border_color(color(palette.border))
        .bg(color(palette.surface_raised))
        .shadow(shadow(if theme.dark {
            SHADOW_LG_DARK
        } else {
            SHADOW_LG_LIGHT
        }))
        .text_color(color(palette.text))
        .text_size(length(metrics.font_md.large))
        .line_height(relative(metrics.line_height_normal))
        .child(scoped(content, |values| values.popup = true));
    let panel = match place {
        ModalPlace::Center | ModalPlace::Top => panel
            .w(width.min(viewport.width - margin))
            .max_h(height.min(viewport.height - margin))
            .border_1()
            .rounded(length(metrics.radius_xl)),
        ModalPlace::Full => panel.w(viewport.width).h(viewport.height),
        ModalPlace::Left => panel
            .h(viewport.height)
            .w(width.min(viewport.width * 0.9))
            .border_r_1(),
        ModalPlace::Right => panel
            .h(viewport.height)
            .w(width.min(viewport.width * 0.9))
            .border_l_1(),
        ModalPlace::Above => panel
            .w(viewport.width)
            .h(height.min(viewport.height * 0.7))
            .border_b_1(),
        ModalPlace::Below => panel
            .w(viewport.width)
            .h(height.min(viewport.height * 0.7))
            .border_t_1(),
    };
    let distance = match place {
        ModalPlace::Center | ModalPlace::Top | ModalPlace::Full => metrics.space_3,
        _ => metrics.space_8,
    };
    let panel = enter(
        (modal.id.clone(), "enter").into(),
        panel,
        DURATION_SLOW,
        cx,
        move |panel, rest| {
            let offset = length(distance * rest);
            let panel = panel.relative();
            match place {
                ModalPlace::Left => panel.left(-offset),
                ModalPlace::Right => panel.left(offset),
                ModalPlace::Above => panel.top(-offset),
                _ => panel.top(offset),
            }
        },
    );
    let backdrop = div().size_full().bg(color(palette.overlay));

    let state = modal.state;
    macro_rules! host {
        ($host:expr) => {{
            let host = $host
                .focus_handle(focus.clone())
                .stacked_layer(layer, layer, topmost)
                .accessibility_label(modal.label)
                .backdrop(backdrop)
                .popup(panel)
                // A form or a button in the panel has its own action for Enter.
                .on_ok(|_, _, _| false)
                .on_cancel(move |_, window, cx| {
                    OpenState::dismiss(&state, window, cx);
                    false
                })
                .when_some(modal.description, |this, description| {
                    this.accessibility_description(description)
                });
            match place {
                ModalPlace::Center | ModalPlace::Full => host,
                ModalPlace::Top => host
                    .items_start()
                    .pt((viewport.height * 0.12).min(length(112.).to_pixels(rem))),
                ModalPlace::Left => host.justify_start(),
                ModalPlace::Right => host.justify_end(),
                ModalPlace::Above => host.items_start(),
                ModalPlace::Below => host.items_end(),
            }
            .into_any_element()
        }};
    }
    let host = if modal.alert {
        host!(base::AlertDialog::new(cx))
    } else {
        host!(base::Dialog::new(cx))
    };
    div()
        .id((modal.id, "layer"))
        .absolute()
        .child(host)
        .into_any_element()
}

/// Lets an element appear. `rest` goes from 1 to 0. Without motion the element is there at once.
pub(crate) fn enter<E: IntoElement + gpui::Styled + 'static>(
    id: ElementId,
    element: E,
    duration: f32,
    cx: &App,
    place: impl Fn(E, f32) -> E + 'static,
) -> AnyElement {
    if cx.reduce_motion() {
        return element.into_any_element();
    }
    let [x1, y1, x2, y2] = EASE_EMPHASIZED;
    let easing = Easing::cubic_bezier(x1, y1, x2, y2).expect("the token is a valid curve");
    element
        .with_animation(
            id,
            Animation::new(Duration::from_secs_f32(duration / 1000.))
                .with_easing(move |progress| easing.sample(progress)),
            move |element, progress| place(element.opacity(progress), 1. - progress),
        )
        .into_any_element()
}

/// The parts of a dialog and of a drawer.
pub(crate) struct ModalContent {
    pub(crate) id: ElementId,
    pub(crate) title: SharedString,
    pub(crate) description: Option<SharedString>,
    /// The name of the button that closes it, and its focus.
    pub(crate) close: Option<(SharedString, FocusHandle)>,
    pub(crate) header_line: bool,
    pub(crate) children: Vec<AnyElement>,
    pub(crate) error: Option<SharedString>,
    pub(crate) footer: Vec<AnyElement>,
}

pub(crate) fn modal_content(content: ModalContent, window: &mut Window, cx: &mut App) -> Div {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let padding = length(metrics.space_5);
    let line = color(palette.border);
    let title = content.title.clone();
    let header = div()
        .flex()
        .flex_none()
        .items_start()
        .justify_between()
        .gap(length(metrics.space_4))
        .p(padding)
        .when(content.header_line, |this| {
            this.border_b_1().border_color(line)
        })
        .child(
            div()
                .min_w_0()
                .child(
                    div()
                        .id("title")
                        .role(Role::Heading)
                        .aria_level(2)
                        .aria_label(content.title.clone())
                        .text_size(length(metrics.font_xl.large))
                        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                        .text_color(color(palette.text_strong))
                        .child(content.title),
                )
                .when_some(content.description, |this, description| {
                    this.child(
                        div()
                            .mt(length(metrics.space_1))
                            .text_color(color(palette.text_muted))
                            .child(gpui::Text::new("description".into(), description)),
                    )
                }),
        )
        .when_some(content.close, |this, (label, focus)| {
            this.child(glyph_button(
                GlyphButton {
                    id: "close",
                    label,
                    glyph: "×",
                    size: metrics.control_height_sm,
                    font: metrics.font_xl.large,
                },
                &focus,
                |window, cx| close_dialog(&ClickEvent::default(), window, cx),
                window,
                cx,
            ))
        });
    let empty = content.children.is_empty();
    div()
        .flex()
        .flex_col()
        .flex_auto()
        .min_h_0()
        .child(header)
        .when(!empty, |this| {
            this.child(
                div().flex().flex_col().flex_auto().min_h_0().child(
                    ScrollArea::new((content.id, "body"))
                        .keyboard(Some(title))
                        .child(div().p(padding).children(content.children)),
                ),
            )
        })
        .when_some(content.error, |this, error| {
            this.child(
                div()
                    .id("error")
                    .role(Role::Alert)
                    .aria_label(error.clone())
                    .flex_none()
                    .px(padding)
                    .pb(padding)
                    .text_color(color(palette.danger))
                    .child(error),
            )
        })
        .when(!content.footer.is_empty(), |this| {
            this.child(
                div()
                    .flex()
                    .flex_none()
                    .flex_wrap()
                    .justify_end()
                    .gap(length(metrics.space_2))
                    .p(padding)
                    .border_t_1()
                    .border_color(line)
                    .children(content.footer),
            )
        })
}

/// A button that shows a sign and has no frame.
pub(crate) struct GlyphButton {
    pub(crate) id: &'static str,
    pub(crate) label: SharedString,
    pub(crate) glyph: &'static str,
    pub(crate) size: f32,
    pub(crate) font: f32,
}

pub(crate) fn glyph_button(
    button: GlyphButton,
    focus: &FocusHandle,
    on_click: impl Fn(&mut Window, &mut App) + 'static,
    window: &Window,
    cx: &App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let (hover, strong) = (color(palette.surface_muted), color(palette.text_strong));
    let button = base::Button::new(button.id)
        .track_focus(focus)
        .accessibility_label(button.label)
        .flex()
        .flex_none()
        .items_center()
        .justify_center()
        .size(length(button.size))
        .rounded(length(metrics.radius_md))
        .text_color(color(palette.text_muted))
        .text_size(length(button.font))
        .line_height(relative(1.))
        .cursor(CursorStyle::PointingHand)
        .hover(move |style| style.bg(hover).text_color(strong))
        .on_click(move |_, window, cx| on_click(window, cx))
        .child(button.glyph);
    focus_ring(
        button,
        focus_visible(focus, window),
        length(metrics.radius_md),
        &theme,
    )
    .into_any_element()
}

/// The handle of an element in a component that has no own state.
pub(crate) fn keyed_focus(
    id: &ElementId,
    name: &'static str,
    window: &mut Window,
    cx: &mut App,
) -> FocusHandle {
    window
        .use_keyed_state((id.clone(), name), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone()
}

/// A trigger with the layer that it opens. Without a trigger it takes no place in the layout.
pub(crate) fn with_trigger(
    id: ElementId,
    trigger: Option<AnyElement>,
    layer: Option<AnyElement>,
) -> AnyElement {
    let root = div().id(id);
    match trigger {
        Some(trigger) => root
            .flex()
            .flex_col()
            .flex_none()
            .max_w_full()
            .child(trigger),
        None => root.absolute().size(px(0.)),
    }
    .children(layer)
    .into_any_element()
}
