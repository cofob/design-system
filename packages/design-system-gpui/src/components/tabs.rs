use std::{collections::HashMap, rc::Rc, time::Duration};

use gpui::{
    Animation, AnimationExt as _, AnyElement, App, Axis, BoxShadow, CursorStyle, ElementId,
    FontWeight, Global, InteractiveElement, IntoElement, KeyDownEvent, ParentElement, RenderOnce,
    Role, ScrollHandle, SharedString, StatefulInteractiveElement, Styled, Window, div, point,
    prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base;

use crate::{
    components::{
        scroll_area::{Scroller, inner_ring, keyboard_scroll, scrollbar},
        value::value,
    },
    scope::scoped,
    theme::{Theme, color, length},
    tokens::{DURATION_NORMAL, FONT_WEIGHT_SEMIBOLD},
};

/// A tab and its content.
pub struct TabItem {
    id: SharedString,
    label: SharedString,
    disabled: bool,
    fills: bool,
    children: Vec<AnyElement>,
}

impl TabItem {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            disabled: false,
            fills: false,
            children: Vec::new(),
        }
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// The content, such as a [`crate::Panel`], fills the tab without space around it and scrolls itself. Use it
    /// with [`Tabs::full_height`].
    pub fn fills(mut self, fills: bool) -> Self {
        self.fills = fills;
        self
    }
}

impl ParentElement for TabItem {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

/// When the keyboard selects a tab.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum TabsActivation {
    /// The arrow keys select it.
    #[default]
    Automatic,
    /// The arrow keys move the focus. Enter or Space selects the tab.
    Manual,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum TabsHeight {
    Content,
    /// At most the height of the parent.
    Scrollable,
    /// The height of the parent.
    Full,
}

type ValueHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// Several pages of content in the same place.
#[derive(IntoElement)]
pub struct Tabs {
    id: ElementId,
    label: SharedString,
    items: Vec<TabItem>,
    value: Option<SharedString>,
    default_value: Option<SharedString>,
    activation: TabsActivation,
    vertical: bool,
    height: TabsHeight,
    sync_key: Option<SharedString>,
    on_value_change: Option<ValueHandler>,
}

impl Tabs {
    /// `label` is the name for screen readers.
    pub fn new(
        id: impl Into<ElementId>,
        label: impl Into<SharedString>,
        items: impl IntoIterator<Item = TabItem>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            items: items.into_iter().collect(),
            value: None,
            default_value: None,
            activation: TabsActivation::default(),
            vertical: false,
            height: TabsHeight::Content,
            sync_key: None,
            on_value_change: None,
        }
    }

    /// Without this value, the component keeps its own state.
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The default is the first tab that is not disabled.
    pub fn default_value(mut self, value: impl Into<SharedString>) -> Self {
        self.default_value = Some(value.into());
        self
    }

    pub fn activation(mut self, activation: TabsActivation) -> Self {
        self.activation = activation;
        self
    }

    pub fn vertical(mut self) -> Self {
        self.vertical = true;
        self
    }

    /// The content scrolls when the parent is lower than the tabs.
    pub fn scrollable(mut self) -> Self {
        self.height = TabsHeight::Scrollable;
        self
    }

    /// The tabs fill the height of the parent.
    pub fn full_height(mut self) -> Self {
        self.height = TabsHeight::Full;
        self
    }

    /// Tabs with the same key have the same selection while the application runs.
    pub fn sync_key(mut self, key: impl Into<SharedString>) -> Self {
        self.sync_key = Some(key.into());
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }
}

#[derive(Default)]
struct TabsState {
    scroll: ScrollHandle,
    shown: Option<usize>,
    moved: bool,
}

/// The selections of the tabs with a key.
#[derive(Default)]
struct SyncedTabs(HashMap<SharedString, SharedString>);

impl Global for SyncedTabs {}

/// The look of a tab.
pub(crate) fn tab_style<E: Styled + InteractiveElement + StatefulInteractiveElement>(
    tab: E,
    selected: bool,
    vertical: bool,
    theme: &Theme,
) -> E {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let strong = color(palette.text_strong);
    let ring = BoxShadow {
        color: color(palette.focus),
        offset: point(px(0.), px(0.)),
        blur_radius: px(0.),
        spread_radius: px(metrics.focus_width),
        inset: true,
    };
    let radius = length(metrics.radius_sm);
    let tab = tab
        .flex_none()
        .px(length(metrics.space_4))
        .border_color(if selected {
            color(palette.marker)
        } else {
            gpui::transparent_black()
        })
        .line_height(relative(metrics.line_height_normal))
        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
        .text_color(if selected {
            strong
        } else {
            color(palette.text_muted)
        })
        .hover(move |style| style.text_color(strong))
        .focus_visible(move |style| style.shadow(vec![ring]).rounded(radius));
    if vertical {
        tab.py(length(metrics.space_2)).border_r(px(3.))
    } else {
        tab.py(length(metrics.space_3))
            .border_b(px(3.))
            .whitespace_nowrap()
    }
}

/// The index of the tab that an arrow key selects.
pub(crate) fn step(key: &str, vertical: bool, current: usize, enabled: &[usize]) -> Option<usize> {
    let (back, forward) = if vertical {
        ("up", "down")
    } else {
        ("left", "right")
    };
    let (first, last) = (*enabled.first()?, *enabled.last()?);
    match key {
        "home" => Some(first),
        "end" => Some(last),
        key if key == forward => Some(
            enabled
                .iter()
                .copied()
                .find(|index| *index > current)
                .unwrap_or(first),
        ),
        key if key == back => Some(
            enabled
                .iter()
                .rev()
                .copied()
                .find(|index| *index < current)
                .unwrap_or(last),
        ),
        _ => None,
    }
}

impl RenderOnce for Tabs {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let first = self
            .items
            .iter()
            .find(|item| !item.disabled)
            .or(self.items.first())
            .map(|item| item.id.clone())
            .unwrap_or_default();
        let default = self.default_value.unwrap_or(first);
        let (kept, set_kept) = value(&self.id, self.value, || default, window, cx);
        let synced = self.sync_key.as_ref().and_then(|key| {
            let value = cx.default_global::<SyncedTabs>().0.get(key).cloned();
            value.filter(|value| self.items.iter().any(|item| item.id == *value))
        });
        let selected = synced.unwrap_or(kept);
        let current = self
            .items
            .iter()
            .position(|item| item.id == selected)
            .unwrap_or(0);

        let ids: Rc<[SharedString]> = self.items.iter().map(|item| item.id.clone()).collect();
        let select = {
            let (ids, selected) = (ids.clone(), selected.clone());
            let (sync_key, on_value_change) = (self.sync_key, self.on_value_change);
            Rc::new(move |index: usize, window: &mut Window, cx: &mut App| {
                let id = &ids[index];
                if *id == selected {
                    return;
                }
                set_kept(id.clone(), cx);
                if let Some(key) = &sync_key {
                    let tabs = &mut cx.default_global::<SyncedTabs>().0;
                    tabs.insert(key.clone(), id.clone());
                    cx.refresh_windows();
                }
                if let Some(on_value_change) = &on_value_change {
                    on_value_change(id, window, cx);
                }
            })
        };

        let (vertical, height) = (self.vertical, self.height);
        let count = self.items.len();
        let enabled: Vec<usize> = (0..count)
            .filter(|index| !self.items[*index].disabled)
            .collect();
        let tabs: Vec<_> = self
            .items
            .iter()
            .enumerate()
            .map(|(index, item)| {
                let select = select.clone();
                let tab = base::Tab::new((self.id.clone(), item.id.to_string()))
                    .selected(index == current)
                    .disabled(item.disabled)
                    .set_position(index + 1, count)
                    .accessibility_label(item.label.clone())
                    .on_click(move |_, window, cx| select(index, window, cx));
                tab_style(tab, index == current, vertical, &theme)
                    .when(vertical, |this| this.justify_start())
                    .cursor(if item.disabled {
                        CursorStyle::OperationNotAllowed
                    } else {
                        CursorStyle::PointingHand
                    })
                    .child(item.label.clone())
            })
            .collect();

        let state =
            window.use_keyed_state((self.id.clone(), "tabs"), cx, |_, _| TabsState::default());
        // The first content has no animation.
        let (scroll, moved) = state.update(cx, |state, _| {
            if state.shown != Some(current) {
                state.scroll.scroll_to_item(current);
                state.moved |= state.shown.is_some();
                state.shown = Some(current);
            }
            (state.scroll.clone(), state.moved)
        });
        let list = base::Tabs::new((self.id.clone(), "list"))
            .axis(if vertical {
                Axis::Vertical
            } else {
                Axis::Horizontal
            })
            .role(Role::TabList)
            .aria_label(self.label)
            .flex()
            .flex_none()
            .gap(length(metrics.space_1))
            .border_color(color(palette.border))
            .track_scroll(&scroll)
            .map(|this| {
                if vertical {
                    this.flex_col().border_r_1().overflow_y_scroll()
                } else {
                    this.max_w_full().border_b_1().overflow_x_scroll()
                }
            })
            .children(tabs);
        // The tab list moves the focus after this.
        let list = div()
            .flex()
            .flex_col()
            .flex_none()
            .max_w_full()
            .when(vertical, |this| this.max_h_full())
            .when(self.activation == TabsActivation::Automatic, |this| {
                this.capture_key_down(move |event: &KeyDownEvent, window, cx| {
                    let key = &event.keystroke;
                    if key.modifiers.modified() {
                        return;
                    }
                    if let Some(index) = step(&key.key, vertical, current, &enabled) {
                        select(index, window, cx);
                    }
                })
            })
            .child(list);

        let item = self.items.into_iter().nth(current);
        let fills = item.as_ref().is_some_and(|item| item.fills) && height == TabsHeight::Full;
        let panel_id = ElementId::from((self.id.clone(), format!("panel-{selected}")));
        let content = item.map(|item| (item.label, item.children));
        let panel = content.map(|(label, children)| {
            let padding = length(if vertical {
                metrics.space_2
            } else {
                metrics.space_5
            });
            let panel = div()
                .id(panel_id.clone())
                .role(Role::TabPanel)
                .aria_label(label)
                .min_w_0();
            if height == TabsHeight::Content {
                return panel.py(padding).children(children).into_any_element();
            }
            let panel = panel
                .relative()
                .flex()
                .flex_col()
                .min_h_0()
                .when(height == TabsHeight::Full, |this| this.flex_1());
            if fills {
                return panel.children(children).into_any_element();
            }
            let scroll = window
                .use_keyed_state((panel_id.clone(), "scroll"), cx, |_, _| ScrollHandle::new())
                .read(cx)
                .clone();
            let ring = inner_ring(&panel_id, 0., &theme, window, cx);
            keyboard_scroll(panel, &panel_id, Scroller::Area(scroll.clone()), window, cx)
                .child(
                    div()
                        .id("content")
                        .min_h_0()
                        .py(padding)
                        .overflow_y_scroll()
                        .track_scroll(&scroll)
                        .children(children),
                )
                .child(scrollbar(panel_id.clone(), &scroll, &theme))
                .children(ring)
                .into_any_element()
        });
        let panel = panel.map(|panel| {
            let panel = scoped(panel, move |values| values.panel_body |= fills);
            let place = div().min_w_0().when(vertical, |this| this.flex_1()).when(
                height != TabsHeight::Content,
                |this| {
                    this.flex()
                        .flex_col()
                        .min_h_0()
                        .when(height == TabsHeight::Full, |this| {
                            if vertical {
                                this.h_full()
                            } else {
                                this.flex_1()
                            }
                        })
                },
            );
            let place = place.child(panel);
            if moved && !cx.reduce_motion() {
                place
                    .with_animation(
                        (self.id.clone(), format!("enter-{selected}")),
                        Animation::new(Duration::from_secs_f32(DURATION_NORMAL / 1000.)),
                        |place, progress| place.opacity(progress),
                    )
                    .into_any_element()
            } else {
                place.into_any_element()
            }
        });

        div()
            .id(self.id)
            .flex()
            .min_w_0()
            .max_w_full()
            .map(|this| {
                if vertical {
                    this.gap(length(if fills { 0. } else { metrics.space_5 }))
                        .items_start()
                } else {
                    this.flex_col()
                }
            })
            .map(|this| match height {
                TabsHeight::Content => this,
                TabsHeight::Scrollable => this.max_h_full().min_h_0(),
                TabsHeight::Full => this.h_full().min_h_0(),
            })
            .child(list)
            .children(panel)
    }
}

#[cfg(test)]
mod tests {
    use super::step;

    #[test]
    fn arrow_keys_skip_disabled_tabs() {
        assert_eq!(step("right", false, 0, &[0, 2]), Some(2));
        assert_eq!(step("right", false, 2, &[0, 2]), Some(0));
        assert_eq!(step("left", false, 0, &[0, 2]), Some(2));
        assert_eq!(step("down", false, 0, &[0, 2]), None);
        assert_eq!(step("down", true, 0, &[0, 2]), Some(2));
        assert_eq!(step("end", true, 0, &[0, 2]), Some(2));
    }
}
