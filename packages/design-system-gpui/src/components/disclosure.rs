use std::{rc::Rc, time::Duration};

use gpui::{
    AnyElement, App, CursorStyle, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement, RenderOnce, SharedString, StatefulInteractiveElement as _, Styled as _, Window,
    div, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base::{self, Easing, MotionReveal, Transition};

use crate::{
    Icon,
    components::{
        text_flow::{TextPart, flow},
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{Theme, color, length},
    tokens::{DURATION_SLOW, EASE_EMPHASIZED, FONT_WEIGHT_SEMIBOLD},
};

pub(crate) type OpenHandler = Rc<dyn Fn(bool, &mut Window, &mut App)>;

/// Content that a person can show and hide.
#[derive(IntoElement)]
pub struct Disclosure {
    id: ElementId,
    heading: SharedString,
    trailing: Option<TextPart>,
    open: Option<bool>,
    default_open: bool,
    animate: bool,
    divided: bool,
    on_open_change: Option<OpenHandler>,
    children: Vec<AnyElement>,
}

impl Disclosure {
    pub fn new(id: impl Into<ElementId>, heading: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            heading: heading.into(),
            trailing: None,
            open: None,
            default_open: false,
            animate: true,
            divided: true,
            on_open_change: None,
            children: Vec::new(),
        }
    }

    /// A short text or a [`crate::Badge`] after the heading.
    pub fn trailing(mut self, trailing: impl Into<TextPart>) -> Self {
        self.trailing = Some(trailing.into());
        self
    }

    /// Without this value, the component keeps its own state.
    pub fn open(mut self, open: bool) -> Self {
        self.open = Some(open);
        self
    }

    pub fn default_open(mut self, open: bool) -> Self {
        self.default_open = open;
        self
    }

    pub fn animate(mut self, animate: bool) -> Self {
        self.animate = animate;
        self
    }

    /// Without lines above and below it, it is lower and fits directly under other content.
    pub fn divided(mut self, divided: bool) -> Self {
        self.divided = divided;
        self
    }

    pub fn on_open_change(
        mut self,
        handler: impl Fn(bool, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_open_change = Some(Rc::new(handler));
        self
    }
}

impl ParentElement for Disclosure {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

/// How far a part of the page is open, from 0 to 1.
pub(crate) fn open_progress(
    id: &ElementId,
    open: bool,
    animate: bool,
    window: &mut Window,
    cx: &mut App,
) -> f32 {
    let [x1, y1, x2, y2] = EASE_EMPHASIZED;
    let easing = Easing::cubic_bezier(x1, y1, x2, y2).expect("the token is a valid curve");
    let duration = if animate { DURATION_SLOW } else { 0. };
    base::transition(
        (id.clone(), "progress"),
        if open { 1. } else { 0. },
        Transition::new(Duration::from_secs_f32(duration / 1000.)).easing(easing),
        window,
        cx,
    )
}

/// Content that opens downwards. Closed content is not in the page.
pub(crate) fn reveal(open: bool, progress: f32, content: impl IntoElement) -> Option<AnyElement> {
    if open && progress >= 1. {
        Some(
            div()
                .id("content")
                .w_full()
                .child(content)
                .into_any_element(),
        )
    } else if open || progress > 0. {
        let progress = progress.max(f32::MIN_POSITIVE);
        Some(MotionReveal::new("content", progress, content.into_any_element()).into_any_element())
    } else {
        None
    }
}

/// The arrow of something that opens. It turns while the content opens.
pub(crate) fn arrow(progress: f32) -> Icon {
    Icon::new(icons::CHEVRON_DOWN)
        .size(8.5)
        .turned(progress / 2.)
}

/// A heading and the content below it.
#[expect(
    clippy::too_many_arguments,
    reason = "the parts of one element, used in two places"
)]
pub(crate) fn section(
    id: ElementId,
    heading: SharedString,
    trailing: Option<TextPart>,
    open: bool,
    animate: bool,
    padding: f32,
    children: Vec<AnyElement>,
    on_toggle: impl Fn(&mut Window, &mut App) + 'static,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let progress = open_progress(&id, open, animate, window, cx);
    let focus = window
        .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone();
    let name = match &trailing {
        Some(trailing) => format!("{heading}, {}", trailing.label).into(),
        None => heading.clone(),
    };
    let trigger = base::Button::new((id.clone(), "trigger"))
        .track_focus(&focus)
        .accessibility_label(name)
        .aria_expanded(open)
        .flex()
        .w_full()
        .items_center()
        .justify_between()
        .gap(length(metrics.space_4))
        .py(length(padding))
        .line_height(relative(metrics.line_height_normal))
        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
        .text_color(color(palette.text_strong))
        .cursor(CursorStyle::PointingHand)
        .on_click(move |_, window, cx| on_toggle(window, cx))
        .child(
            div()
                .flex()
                .flex_wrap()
                .items_center()
                .min_w_0()
                .gap(length(metrics.space_2))
                .child(div().min_w_0().child(heading))
                .children(trailing.map(|part| flow(div(), vec![part], false))),
        )
        .child(
            div()
                .flex()
                .flex_none()
                .items_center()
                .justify_center()
                .size(length(metrics.icon_4))
                .child(arrow(progress)),
        );
    let content = div()
        .w_full()
        .pb(length(padding))
        .text_color(color(palette.text_muted))
        .when(progress < 1., |this| this.opacity(progress))
        .children(children);
    div()
        .id(id)
        .w_full()
        .min_w_0()
        .child(focus_ring(
            trigger,
            focus_visible(&focus, window),
            length(0.),
            &theme,
        ))
        .children(reveal(open, progress, content))
        .into_any_element()
}

impl RenderOnce for Disclosure {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (open, set_open) = value(&self.id, self.open, || self.default_open, window, cx);
        let on_open_change = self.on_open_change;
        let metrics = theme.metrics;
        let padding = if self.divided {
            metrics.space_4
        } else {
            metrics.space_2
        };
        let content = section(
            self.id,
            self.heading,
            self.trailing,
            open,
            self.animate,
            padding,
            self.children,
            move |window, cx| {
                set_open(!open, cx);
                if let Some(on_open_change) = &on_open_change {
                    on_open_change(!open, window, cx);
                }
            },
            window,
            cx,
        );
        div()
            .w_full()
            .min_w_0()
            .when(self.divided, |this| {
                this.border_y_1().border_color(color(theme.palette.border))
            })
            .child(content)
    }
}
