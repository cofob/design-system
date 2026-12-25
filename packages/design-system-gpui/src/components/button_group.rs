use gpui::{
    AnyElement, App, Axis, ElementId, InteractiveElement as _, IntoElement, ParentElement,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px,
};

use crate::{
    scope::scoped,
    theme::{Theme, length},
};

/// The place of a button in an attached group.
#[derive(Clone, Copy)]
pub(crate) struct GroupPlace {
    pub(crate) axis: Axis,
    pub(crate) first: bool,
    pub(crate) last: bool,
}

/// Buttons for related actions.
#[derive(IntoElement)]
pub struct ButtonGroup {
    id: ElementId,
    label: SharedString,
    axis: Axis,
    attached: bool,
    children: Vec<AnyElement>,
}

impl ButtonGroup {
    /// The label is the name for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            axis: Axis::Horizontal,
            attached: false,
            children: Vec::new(),
        }
    }

    pub fn vertical(mut self) -> Self {
        self.axis = Axis::Vertical;
        self
    }

    /// Joins the buttons into one shape.
    pub fn attached(mut self, attached: bool) -> Self {
        self.attached = attached;
        self
    }
}

impl ParentElement for ButtonGroup {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for ButtonGroup {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let (axis, attached) = (self.axis, self.attached);
        let vertical = axis == Axis::Vertical;
        let count = self.children.len();
        let children = self.children.into_iter().enumerate().map(|(index, child)| {
            if !attached {
                return child;
            }
            let (first, last) = (index == 0, index + 1 == count);
            scoped(
                // The borders of two buttons are one line.
                div()
                    .when(!first && !vertical, |this| this.ml(px(-1.)))
                    .when(!first && vertical, |this| this.mt(px(-1.)))
                    .child(child),
                move |values| values.group = Some(GroupPlace { axis, first, last }),
            )
            .into_any_element()
        });
        div()
            .id(self.id)
            .role(Role::Group)
            .aria_label(self.label)
            .flex()
            .flex_none()
            .max_w_full()
            .map(|this| match (vertical, attached) {
                (true, _) => this.flex_col().items_stretch(),
                (false, true) => this.items_stretch(),
                (false, false) => this.flex_wrap().items_center(),
            })
            .when(!attached, |this| this.gap(length(metrics.space_2)))
            .children(children)
    }
}
