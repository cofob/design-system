//! What the layout components share.

use gpui::{
    AnyElement, App, Div, ElementId, InteractiveElement as _, IntoElement as _, ParentElement as _,
    Pixels, Role, SharedString, Stateful, StatefulInteractiveElement as _, Styled as _, Window,
    canvas, div, prelude::FluentBuilder as _,
};

use crate::{
    components::field::FieldPlace,
    scope::{self, scoped},
    theme::ROOT_FONT_SIZE,
    tokens::Metrics,
};

/// The space between children.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Gap {
    None,
    Xs,
    Sm,
    #[default]
    Md,
    Lg,
    Xl,
}

impl Gap {
    pub(crate) fn size(self, metrics: &Metrics) -> f32 {
        match self {
            Self::None => 0.,
            Self::Xs => metrics.space_1,
            Self::Sm => metrics.space_2,
            Self::Md => metrics.space_4,
            Self::Lg => metrics.space_8,
            Self::Xl => metrics.space_12,
        }
    }
}

/// The place of children across the direction of the layout.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Align {
    Start,
    Center,
    End,
    Baseline,
    Stretch,
}

impl Align {
    pub(crate) fn apply(self, layout: Div) -> Div {
        match self {
            Self::Start => layout.items_start(),
            Self::Center => layout.items_center(),
            Self::End => layout.items_end(),
            Self::Baseline => layout.items_baseline(),
            Self::Stretch => layout.items_stretch(),
        }
    }
}

/// The identifier and the name of a layout that is a list for screen readers.
#[derive(Default)]
pub(crate) struct List {
    pub(crate) id: Option<ElementId>,
    pub(crate) label: Option<SharedString>,
}

impl List {
    /// Puts the children into the layout, each as an item when the layout is a list.
    pub(crate) fn fill(self, layout: Div, mut children: Vec<AnyElement>) -> Stateful<Div> {
        // Fields in a layout have their labels above, also when the layout is in a FieldLayout.
        if scope::values().field != FieldPlace::Column {
            for child in &mut children {
                let field = std::mem::replace(child, gpui::Empty.into_any_element());
                *child =
                    scoped(field, |values| values.field = FieldPlace::Column).into_any_element();
            }
        }
        let Some(id) = self.id else {
            return layout.id("layout").children(children);
        };
        layout
            .id(id)
            .role(Role::List)
            .when_some(self.label, |this, label| this.aria_label(label))
            .children(children.into_iter().enumerate().map(|(index, child)| {
                div()
                    .id(("item", index))
                    .min_w_0()
                    .role(Role::ListItem)
                    .child(child)
            }))
    }
}

/// Builds a layout from its own width, in pixels at a zoom of 1.
///
/// gpui cannot measure the parent before the layout, so a new width is used in the next frame.
pub(crate) fn with_width(
    id: &ElementId,
    window: &mut Window,
    cx: &mut App,
    build: impl FnOnce(f32) -> Div,
) -> Div {
    let state = window.use_keyed_state((id.clone(), "width"), cx, |window, _| {
        window.viewport_size().width
    });
    let known: Pixels = *state.read(cx);
    build(known / window.rem_size() * ROOT_FONT_SIZE)
        .relative()
        .child(
            canvas(
                move |bounds, window, _| {
                    let width = bounds.size.width;
                    if width != known {
                        window.on_next_frame(move |_, cx| {
                            state.update(cx, |state, cx| {
                                *state = width;
                                cx.notify();
                            });
                        });
                    }
                },
                |_, _, _, _| {},
            )
            .absolute()
            .top_0()
            .left_0()
            .right_0()
            .h_0(),
        )
}
