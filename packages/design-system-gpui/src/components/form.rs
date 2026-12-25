use gpui::{
    AnyElement, App, ElementId, FocusHandle, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::input::Enter;

use crate::{
    components::{
        field::FieldPlace,
        link::{Link, LinkUnderline},
    },
    scope::scoped,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

type SubmitHandler = Box<dyn Fn(&mut Window, &mut App)>;

/// Fields that a person sends together. Enter in a field calls [`Form::on_submit`].
#[derive(IntoElement)]
pub struct Form {
    id: ElementId,
    errors: Vec<(FocusHandle, SharedString)>,
    summary: Option<SharedString>,
    pending: bool,
    on_submit: Option<SubmitHandler>,
    children: Vec<AnyElement>,
}

impl Form {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            errors: Vec::new(),
            summary: None,
            pending: false,
            on_submit: None,
            children: Vec::new(),
        }
    }

    /// The controls that are not valid, with their messages. The first one gets the focus after a new error. Also set
    /// the error of each control.
    pub fn errors(mut self, errors: impl IntoIterator<Item = (FocusHandle, SharedString)>) -> Self {
        self.errors = errors.into_iter().collect();
        self
    }

    /// Title of the error summary. Without it, the form has no summary.
    pub fn summary(mut self, title: impl Into<SharedString>) -> Self {
        self.summary = Some(title.into());
        self
    }

    /// Blocks another submit.
    pub fn pending(mut self, pending: bool) -> Self {
        self.pending = pending;
        self
    }

    /// Enter in a field. Call the same function from the button of the form.
    pub fn on_submit(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_submit = Some(Box::new(handler));
        self
    }
}

impl gpui::ParentElement for Form {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Form {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let known =
            window.use_keyed_state((self.id.clone(), "errors"), cx, |_, _| self.errors.clone());
        if *known.read(cx) != self.errors {
            let first = self.errors.first().map(|(focus, _)| focus.clone());
            let new = self
                .errors
                .iter()
                .any(|error| !known.read(cx).contains(error));
            known.update(cx, |known, _| known.clone_from(&self.errors));
            if let Some(focus) = first.filter(|_| new) {
                window.on_next_frame(move |window, cx| focus.focus(window, cx));
            }
        }
        let summary = self
            .summary
            .filter(|_| !self.errors.is_empty())
            .map(|title| {
                div()
                    .id("summary")
                    .role(Role::Group)
                    .aria_label(title.clone())
                    .flex()
                    .flex_col()
                    .px(length(metrics.space_4))
                    .py(length(metrics.space_3))
                    .border_1()
                    .border_color(color(palette.danger_border))
                    .rounded(length(metrics.radius_lg))
                    .bg(color(palette.danger_surface))
                    .text_color(color(palette.danger))
                    .child(
                        div()
                            .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
                            .child(title),
                    )
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(length(metrics.space_1))
                            .children(self.errors.into_iter().enumerate().map(
                                |(index, (focus, message))| {
                                    Link::new(("error", index), message)
                                        .quiet(true)
                                        .underline(LinkUnderline::Always)
                                        .on_click(move |_, window, cx| focus.focus(window, cx))
                                },
                            )),
                    )
            });
        let pending = self.pending;
        div()
            .id(self.id)
            .role(Role::Form)
            .when(pending, |this| {
                this.a11y_synthetic_children(|node| node.parent_node().set_busy())
            })
            .flex()
            .flex_col()
            .w_full()
            .gap(length(metrics.space_4))
            .when_some(self.on_submit.filter(|_| !pending), |this, on_submit| {
                this.on_action(move |_: &Enter, window, cx| on_submit(window, cx))
            })
            .children(summary)
            .children(
                self.children
                    .into_iter()
                    .map(|child| scoped(child, |values| values.field = FieldPlace::Form)),
            )
    }
}
