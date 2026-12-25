//! The panel that a field opens below itself.

use gpui::{
    AnyElement, App, Bounds, Context, ElementId, Entity, FocusHandle, InteractiveElement as _,
    IntoElement, KeyDownEvent, ParentElement as _, Pixels, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Subscription, Window, div, relative,
};
use gpui_kit::base::{ElementExt as _, Popup, actions::Cancel};

use crate::{
    components::modal::PANEL_CONTEXT,
    scope::scoped,
    theme::{Theme, color, length, shadow},
    tokens::{SHADOW_MD_DARK, SHADOW_MD_LIGHT},
};

pub(crate) struct FieldPopup {
    open: bool,
    panel: FocusHandle,
    /// The control that had the focus before.
    back: Option<FocusHandle>,
    bounds: Bounds<Pixels>,
    _focus_out: Subscription,
}

impl FieldPopup {
    pub(crate) fn state(id: &ElementId, window: &mut Window, cx: &mut App) -> Entity<Self> {
        window.use_keyed_state((id.clone(), "popup-state"), cx, |window, cx| {
            let panel = cx.focus_handle();
            let focus_out = cx.on_focus_out(&panel, window, |state: &mut Self, _, _, cx| {
                state.open = false;
                cx.notify();
            });
            Self {
                open: false,
                panel,
                back: None,
                bounds: Bounds::default(),
                _focus_out: focus_out,
            }
        })
    }

    pub(crate) fn is_open(&self) -> bool {
        self.open
    }

    /// Opens the panel and focuses a control in it.
    pub(crate) fn open(
        &mut self,
        focus: &FocusHandle,
        back: &FocusHandle,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        self.open = true;
        self.back = Some(back.clone());
        focus.focus(window, cx);
        cx.notify();
    }

    /// Closes the panel and moves the focus back.
    pub(crate) fn close(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.open = false;
        if let Some(back) = self.back.take() {
            back.focus(window, cx);
        }
        cx.notify();
    }
}

/// The control with its panel. Give the content only while the panel is open.
pub(crate) fn field_popup(
    id: &ElementId,
    label: SharedString,
    state: &Entity<FieldPopup>,
    control: impl IntoElement,
    content: Option<AnyElement>,
    window: &mut Window,
    cx: &mut App,
) -> Popup {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let control = div()
        .w_full()
        .on_prepaint({
            let state = state.clone();
            move |bounds, _, cx| state.update(cx, |state, _| state.bounds = bounds)
        })
        .child(control);
    let popup = Popup::new((id.clone(), "popup"), control)
        .offset(length(metrics.space_1).to_pixels(window.rem_size()))
        .w_full();
    let Some(content) = content else {
        return popup;
    };
    let panel = state.read(cx).panel.clone();
    popup.content(
        div()
            .id((id.clone(), "panel"))
            .role(Role::Dialog)
            .aria_label(label)
            .track_focus(&panel)
            .tab_stop(false)
            .p(length(metrics.space_3))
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
            .occlude()
            .key_context(PANEL_CONTEXT)
            // In a dialog Escape is an action.
            .on_action({
                let state = state.clone();
                move |_: &Cancel, window, cx| {
                    state.update(cx, |state, cx| state.close(window, cx));
                }
            })
            .on_key_down({
                let state = state.clone();
                move |event: &KeyDownEvent, window, cx| {
                    if event.keystroke.key == "escape" {
                        cx.stop_propagation();
                        state.update(cx, |state, cx| state.close(window, cx));
                    }
                }
            })
            .on_mouse_down_out({
                let state = state.clone();
                move |event, _, cx| {
                    state.update(cx, |state, cx| {
                        // The button in the field closes the panel itself.
                        if !state.bounds.contains(&event.position) {
                            state.open = false;
                            cx.notify();
                        }
                    });
                }
            })
            .child(scoped(content, |values| values.popup = true)),
    )
}
