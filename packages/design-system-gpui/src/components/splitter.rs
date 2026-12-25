use std::{collections::BTreeMap, rc::Rc};

use gpui::{
    Along as _, AnyElement, App, AppContext as _, Axis, Context, DragMoveEvent, ElementId, Empty,
    FocusHandle, InteractiveElement as _, IntoElement, KeyDownEvent, Length, MouseButton,
    MouseDownEvent, ParentElement as _, Pixels, Point, Render, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, accesskit::Orientation, div,
    prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base::{ElementExt as _, resize_handle};

use crate::{
    components::value::value,
    theme::{ROOT_FONT_SIZE, Theme, color, length},
};

/// The size of an area in a [`Splitter`].
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum SplitterSize {
    /// Pixels at a zoom of 1.
    Pixels(f32),
    /// A part of the splitter, from 0 to 100.
    Percent(f32),
}

impl From<f32> for SplitterSize {
    fn from(pixels: f32) -> Self {
        Self::Pixels(pixels)
    }
}

impl SplitterSize {
    fn amount(self) -> f32 {
        match self {
            Self::Pixels(amount) | Self::Percent(amount) => amount,
        }
    }

    fn pixels(self, total: f32) -> f32 {
        match self {
            Self::Pixels(pixels) => pixels,
            Self::Percent(percent) => percent / 100. * total,
        }
    }

    /// The same unit with another number of pixels.
    fn with_pixels(self, pixels: f32, total: f32) -> Self {
        match self {
            Self::Pixels(_) => Self::Pixels(pixels.round()),
            Self::Percent(_) => Self::Percent((pixels / total * 10_000.).round() / 100.),
        }
    }

    fn is_percent(self) -> bool {
        matches!(self, Self::Percent(_))
    }

    fn length(self) -> Length {
        match self {
            Self::Pixels(pixels) => length(pixels).into(),
            Self::Percent(percent) => relative(percent / 100.).into(),
        }
    }
}

/// The sizes that a person changed, by the identifier of the area.
pub type SplitterValue = BTreeMap<SharedString, SplitterSize>;

/// An area of a [`Splitter`].
pub struct SplitterPane {
    id: SharedString,
    label: Option<SharedString>,
    size: Option<SplitterSize>,
    min: SplitterSize,
    max: Option<SplitterSize>,
    content: AnyElement,
}

impl SplitterPane {
    pub fn new(id: impl Into<SharedString>, content: impl IntoElement) -> Self {
        Self {
            id: id.into(),
            label: None,
            size: None,
            min: SplitterSize::Pixels(40.),
            max: None,
            content: content.into_any_element(),
        }
    }

    /// The name of the line that changes the size of this area. The default is the identifier.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The first size, and the size after a double click. The area without a size takes the space that remains.
    pub fn size(mut self, size: impl Into<SplitterSize>) -> Self {
        self.size = Some(size.into());
        self
    }

    /// The default is 40 pixels.
    pub fn min(mut self, min: impl Into<SplitterSize>) -> Self {
        self.min = min.into();
        self
    }

    pub fn max(mut self, max: impl Into<SplitterSize>) -> Self {
        self.max = Some(max.into());
        self
    }
}

type SizesHandler = Rc<dyn Fn(&SplitterValue, &mut Window, &mut App)>;

/// Areas with lines between them that change their sizes. It fills its parent.
#[derive(IntoElement)]
pub struct Splitter {
    id: ElementId,
    axis: Axis,
    panes: Vec<SplitterPane>,
    value: Option<SplitterValue>,
    default_value: SplitterValue,
    on_value_change: Option<SizesHandler>,
    on_value_commit: Option<SizesHandler>,
}

impl Splitter {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            axis: Axis::Horizontal,
            panes: Vec::new(),
            value: None,
            default_value: SplitterValue::new(),
            on_value_change: None,
            on_value_commit: None,
        }
    }

    /// Puts the areas below each other.
    pub fn vertical(mut self) -> Self {
        self.axis = Axis::Vertical;
        self
    }

    pub fn pane(mut self, pane: SplitterPane) -> Self {
        self.panes.push(pane);
        self
    }

    /// Sets the changed sizes from outside. Update them in [`Splitter::on_value_change`].
    pub fn value(mut self, value: SplitterValue) -> Self {
        self.value = Some(value);
        self
    }

    /// The first changed sizes, when the splitter keeps them.
    pub fn default_value(mut self, value: SplitterValue) -> Self {
        self.default_value = value;
        self
    }

    /// Runs for each step of a drag.
    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SplitterValue, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }

    /// Runs when the person has finished a change.
    pub fn on_value_commit(
        mut self,
        handler: impl Fn(&SplitterValue, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_commit = Some(Rc::new(handler));
        self
    }
}

#[derive(Clone)]
struct Model {
    id: SharedString,
    /// The area that takes the space that remains has none.
    size: Option<SplitterSize>,
    min: SplitterSize,
    max: Option<SplitterSize>,
}

/// The areas with their sizes on the screen.
#[derive(Clone)]
struct Layout {
    models: Vec<Model>,
    flexible: usize,
    /// In pixels at a zoom of 1. They are zero before the first frame.
    sizes: Vec<f32>,
    total: f32,
}

impl Layout {
    /// The last area without a size is flexible, or the last one. Other areas without a size get equal parts.
    fn new(panes: &[SplitterPane], value: &SplitterValue, measured: &Measured) -> Self {
        let flexible = panes
            .iter()
            .rposition(|pane| pane.size.is_none())
            .unwrap_or(panes.len().saturating_sub(1));
        let part = SplitterSize::Percent((10_000. / panes.len().max(1) as f32).round() / 100.);
        let models = panes
            .iter()
            .enumerate()
            .map(|(index, pane)| Model {
                id: pane.id.clone(),
                size: (index != flexible)
                    .then(|| value.get(&pane.id).copied().or(pane.size).unwrap_or(part)),
                min: pane.min,
                max: pane.max.filter(|_| index != flexible),
            })
            .collect();
        let mut sizes = measured.sizes.clone();
        sizes.resize(panes.len(), 0.);
        Self {
            models,
            flexible,
            sizes,
            total: measured.total,
        }
    }

    /// The smallest and the largest size that the area can have now.
    fn limits(&self, index: usize) -> (f32, f32) {
        let model = &self.models[index];
        let size = self.sizes[index];
        let rest = self.sizes[self.flexible] - self.models[self.flexible].min.pixels(self.total);
        let min = model.min.pixels(self.total).min(size);
        let max = model
            .max
            .map_or(f32::INFINITY, |max| max.pixels(self.total))
            .min(size + rest.max(0.));
        (min, max.max(min))
    }

    /// The changed sizes after one area gets another size.
    fn resized(&self, index: usize, pixels: f32, value: &SplitterValue) -> Option<SplitterValue> {
        let model = &self.models[index];
        let size = model.size.filter(|_| self.total > 0.)?;
        let (min, max) = self.limits(index);
        let pixels = pixels.clamp(min, max);
        let next = size.with_pixels(pixels, self.total);
        if (pixels - self.sizes[index]).abs() < 0.5 || next == size {
            return None;
        }
        let mut value = value.clone();
        value.insert(model.id.clone(), next);
        // Areas that had no space for their size keep the size that they have now. Otherwise they would grow.
        for (other, model) in self.models.iter().enumerate() {
            let Some(size) = model.size.filter(|_| other != index) else {
                continue;
            };
            let max = model
                .max
                .map_or(f32::INFINITY, |max| max.pixels(self.total));
            if self.sizes[other] < size.pixels(self.total).min(max) - 1. {
                value.insert(
                    model.id.clone(),
                    size.with_pixels(self.sizes[other], self.total),
                );
            }
        }
        Some(value)
    }

    /// The area that the line before `index` changes, and whether a move to the end makes it larger.
    fn target(&self, line: usize) -> (usize, f32) {
        if line <= self.flexible {
            (line - 1, 1.)
        } else {
            (line, -1.)
        }
    }

    /// The smallest size of an area. In a splitter that is smaller than all of them, each keeps its part.
    fn min_length(&self, index: usize) -> Length {
        let min = self.models[index].min;
        let mut fixed = 0.;
        let mut free = self.total - (self.models.len() - 1) as f32;
        for model in &self.models {
            match model.min {
                SplitterSize::Pixels(pixels) => fixed += pixels,
                SplitterSize::Percent(_) => free -= model.min.pixels(self.total),
            }
        }
        match min {
            SplitterSize::Pixels(pixels) if self.total > 0. && fixed > free => {
                length(free.max(0.) * pixels / fixed).into()
            }
            min => min.length(),
        }
    }
}

struct Drag {
    line: usize,
    start: Point<Pixels>,
    size: f32,
    before: SplitterValue,
    changed: Option<SplitterValue>,
}

#[derive(Default)]
struct Measured {
    sizes: Vec<f32>,
    total: f32,
    drag: Option<Drag>,
}

/// The line that moves.
#[derive(Clone)]
struct DraggedLine(ElementId);

impl Render for DraggedLine {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        Empty
    }
}

type Reset = Rc<dyn Fn(&mut Window, &mut App)>;

impl RenderOnce for Splitter {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let palette = theme.palette;
        let axis = self.axis;
        let horizontal = axis == Axis::Horizontal;
        let zoom = window.rem_size() / px(ROOT_FONT_SIZE);
        let (current, set) = value(&self.id, self.value, || self.default_value, window, cx);
        let state = window.use_keyed_state((self.id.clone(), "splitter"), cx, |_, _| {
            Measured::default()
        });
        let layout = Rc::new(Layout::new(&self.panes, &current, state.read(cx)));

        let report: SizesHandler = {
            let on_value_change = self.on_value_change;
            Rc::new(move |value, window, cx| {
                set(value.clone(), cx);
                if let Some(on_value_change) = &on_value_change {
                    on_value_change(value, window, cx);
                }
            })
        };
        let commit: SizesHandler = {
            let on_value_commit = self.on_value_commit;
            Rc::new(move |value, window, cx| {
                if let Some(on_value_commit) = &on_value_commit {
                    on_value_commit(value, window, cx);
                }
            })
        };
        let finish = {
            let (state, commit) = (state.clone(), commit.clone());
            move |window: &mut Window, cx: &mut App| {
                let drag = state.update(cx, |state, cx| {
                    cx.notify();
                    state.drag.take()
                });
                if let Some(changed) = drag.and_then(|drag| drag.changed) {
                    commit(&changed, window, cx);
                }
            }
        };

        let mut parts: Vec<AnyElement> = Vec::new();
        let labels: Vec<SharedString> = self
            .panes
            .iter()
            .map(|pane| pane.label.clone().unwrap_or_else(|| pane.id.clone()))
            .collect();
        for (index, pane) in self.panes.into_iter().enumerate() {
            let mut handle = None;
            if index > 0 {
                let (target, sign) = layout.target(index);
                let focus: FocusHandle = window
                    .use_keyed_state((self.id.clone(), format!("line-{index}")), cx, |_, cx| {
                        cx.focus_handle()
                    })
                    .read(cx)
                    .clone();
                let dragged = state
                    .read(cx)
                    .drag
                    .as_ref()
                    .is_some_and(|drag| drag.line == index);
                let marked = dragged || crate::focus_ring::focus_visible(&focus, window);
                let reset: Reset = {
                    let (layout, current) = (layout.clone(), current.clone());
                    let (report, commit) = (report.clone(), commit.clone());
                    Rc::new(move |window, cx| {
                        let mut value = current.clone();
                        if value.remove(&layout.models[target].id).is_some() {
                            report(&value, window, cx);
                            commit(&value, window, cx);
                        }
                    })
                };

                let (min, max) = layout.limits(target);
                let in_unit = |pixels: f32| {
                    let percent = layout.models[target]
                        .size
                        .is_some_and(SplitterSize::is_percent);
                    f64::from(if percent && layout.total > 0. {
                        (pixels / layout.total * 100.).round()
                    } else {
                        pixels.round()
                    })
                };
                parts.push(
                    div()
                        .id((self.id.clone(), format!("line-{index}")))
                        .role(Role::Splitter)
                        .aria_label(labels[target].clone())
                        .aria_orientation(if horizontal {
                            Orientation::Vertical
                        } else {
                            Orientation::Horizontal
                        })
                        .aria_numeric_value(in_unit(layout.sizes[target]))
                        .aria_min_numeric_value(in_unit(min))
                        .aria_max_numeric_value(in_unit(max))
                        .track_focus(&focus.clone().tab_stop(true))
                        .flex_none()
                        .map(|this| {
                            if horizontal {
                                this.w(px(1.)).h_full()
                            } else {
                                this.h(px(1.)).w_full()
                            }
                        })
                        .bg(color(palette.border))
                        .on_key_down({
                            let (state, layout, current) =
                                (state.clone(), layout.clone(), current.clone());
                            let (report, commit, reset) =
                                (report.clone(), commit.clone(), reset.clone());
                            move |event: &KeyDownEvent, window, cx| {
                                let key = &event.keystroke;
                                if key.modifiers.modified() {
                                    return;
                                }
                                if state.read(cx).drag.is_some() {
                                    if key.key == "escape" {
                                        cx.stop_propagation();
                                        cx.stop_active_drag(window);
                                        let drag = state.update(cx, |state, _| state.drag.take());
                                        if let Some(drag) =
                                            drag.filter(|drag| drag.changed.is_some())
                                        {
                                            report(&drag.before, window, cx);
                                        }
                                        window.refresh();
                                    }
                                    return;
                                }
                                let (back, forward) = if horizontal {
                                    ("left", "right")
                                } else {
                                    ("up", "down")
                                };
                                let size = layout.sizes[target];
                                let next = match key.key.as_str() {
                                    key if key == forward => size + 16. * sign,
                                    key if key == back => size - 16. * sign,
                                    "home" => 0.,
                                    "end" => f32::MAX,
                                    "enter" => {
                                        cx.stop_propagation();
                                        return reset(window, cx);
                                    }
                                    _ => return,
                                };
                                cx.stop_propagation();
                                if let Some(value) = layout.resized(target, next, &current) {
                                    report(&value, window, cx);
                                    commit(&value, window, cx);
                                }
                            }
                        })
                        .into_any_element(),
                );
                let accent = color(palette.focus);
                handle = Some(
                    resize_handle((self.id.clone(), format!("handle-{index}")), axis)
                        .with_appearance(Rc::new(move |handle, _, _| {
                            let visible = marked || handle.is_active();
                            // The line of the splitter is below the handle.
                            let thickness = if visible { 3. } else { 1. };
                            Some(
                                div()
                                    .flex_none()
                                    .group_hover("handle", move |style| style.bg(accent))
                                    .when(visible, |this| this.bg(accent))
                                    .map(|this| {
                                        if horizontal {
                                            this.h_full()
                                                .w(px(thickness))
                                                .ml(px((1. - thickness) / 2.))
                                        } else {
                                            this.w_full()
                                                .h(px(thickness))
                                                .mt(px((1. - thickness) / 2.))
                                        }
                                    })
                                    .into_any_element(),
                            )
                        }))
                        .on_drag(DraggedLine(self.id.clone()), |line, _, _, cx| {
                            cx.new(|_| line.clone())
                        })
                        .on_mouse_down(MouseButton::Left, {
                            let (state, layout, current) =
                                (state.clone(), layout.clone(), current.clone());
                            move |event: &MouseDownEvent, window, cx| {
                                focus.focus(window, cx);
                                state.update(cx, |state, cx| {
                                    state.drag = Some(Drag {
                                        line: index,
                                        start: event.position,
                                        size: layout.sizes[target],
                                        before: current.clone(),
                                        changed: None,
                                    });
                                    cx.notify();
                                });
                            }
                        })
                        .on_click(move |event, window, cx| {
                            if event.click_count() == 2 {
                                reset(window, cx);
                            }
                        }),
                );
            }
            let size = layout.models[index].size;
            let max = layout.models[index].max;
            let largest = match (size, max) {
                (Some(size), Some(max)) if size.is_percent() == max.is_percent() => {
                    if size.amount() < max.amount() {
                        Some(size)
                    } else {
                        Some(max)
                    }
                }
                (Some(size), Some(max)) if layout.total > 0. => {
                    if size.pixels(layout.total) < max.pixels(layout.total) {
                        Some(size)
                    } else {
                        Some(max)
                    }
                }
                (size, _) => size,
            };
            let basis = size.map_or(px(0.).into(), SplitterSize::length);
            let min = layout.min_length(index);
            let measure = state.clone();
            parts.push(
                div()
                    .relative()
                    .flex_grow(1.)
                    .flex_shrink(1.)
                    .flex_basis(basis)
                    .map(|this| {
                        if horizontal {
                            this.h_full()
                                .min_w(min)
                                .when_some(largest, |this, max| this.max_w(max.length()))
                        } else {
                            this.w_full()
                                .min_h(min)
                                .when_some(largest, |this, max| this.max_h(max.length()))
                        }
                    })
                    .on_prepaint(move |bounds, window, cx| {
                        let size = bounds.size.along(axis) / px(1.) / zoom;
                        measure.update(cx, |state, _| {
                            if state.sizes.len() <= index {
                                state.sizes.resize(index + 1, 0.);
                            }
                            if (state.sizes[index] - size).abs() > 0.1 {
                                state.sizes[index] = size;
                                window.request_animation_frame();
                            }
                        });
                    })
                    .child(div().size_full().overflow_hidden().child(pane.content))
                    // The handle comes after the content, so that it is above it.
                    .children(handle.map(|handle| {
                        div()
                            .absolute()
                            .map(|this| {
                                if horizontal {
                                    this.top_0().left(px(-1.)).h_full().w(px(1.))
                                } else {
                                    this.left_0().top(px(-1.)).w_full().h(px(1.))
                                }
                            })
                            .child(handle)
                    }))
                    .into_any_element(),
            );
        }

        let me = self.id.clone();
        let measure = state.clone();
        let finish_outside = finish.clone();
        div()
            .id(self.id)
            .flex()
            .size_full()
            .min_w_0()
            .min_h_0()
            .when(!horizontal, |this| this.flex_col())
            .on_prepaint(move |bounds, _, cx| {
                measure.update(cx, |state, _| {
                    state.total = bounds.size.along(axis) / px(1.) / zoom;
                });
            })
            .on_drag_move({
                let state = state.clone();
                move |event: &DragMoveEvent<DraggedLine>, window, cx| {
                    if event.drag(cx).0 != me {
                        return;
                    }
                    let Some((line, start, size)) = state
                        .read(cx)
                        .drag
                        .as_ref()
                        .map(|drag| (drag.line, drag.start, drag.size))
                    else {
                        return;
                    };
                    let distance = (event.event.position.along(axis) - start.along(axis)) / px(1.);
                    let (target, sign) = layout.target(line);
                    let Some(value) =
                        layout.resized(target, size + distance / zoom * sign, &current)
                    else {
                        return;
                    };
                    state.update(cx, |state, cx| {
                        if let Some(drag) = &mut state.drag {
                            drag.changed = Some(value.clone());
                        }
                        cx.notify();
                    });
                    report(&value, window, cx);
                }
            })
            .on_mouse_up(MouseButton::Left, move |_, window, cx| finish(window, cx))
            .on_mouse_up_out(MouseButton::Left, move |_, window, cx| {
                finish_outside(window, cx);
            })
            .children(parts)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn panes() -> Vec<SplitterPane> {
        vec![
            SplitterPane::new("folders", Empty)
                .size(160.)
                .min(100.)
                .max(240.),
            SplitterPane::new("messages", Empty).min(120.),
            SplitterPane::new("message", Empty)
                .size(SplitterSize::Percent(40.))
                .min(SplitterSize::Percent(20.))
                .max(SplitterSize::Percent(60.)),
        ]
    }

    #[test]
    fn respects_the_limits() {
        let measured = Measured {
            sizes: vec![160., 440., 400.],
            total: 1000.,
            drag: None,
        };
        let value = SplitterValue::new();
        let layout = Layout::new(&panes(), &value, &measured);
        assert_eq!(layout.flexible, 1);
        assert_eq!(layout.target(1), (0, 1.));
        assert_eq!(layout.target(2), (2, -1.));
        assert_eq!(layout.limits(0), (100., 240.));
        assert_eq!(layout.limits(2), (200., 600.));
        let wide = layout.resized(2, 450., &value).unwrap();
        assert_eq!(wide["message"], SplitterSize::Percent(45.));
        let small = layout.resized(0, 0., &value).unwrap();
        assert_eq!(small["folders"], SplitterSize::Pixels(100.));
        assert!(layout.resized(0, 160., &value).is_none());
    }
}
