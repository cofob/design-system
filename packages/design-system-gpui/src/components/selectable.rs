//! Text that a person can select with the pointer and copy.

use std::{cell::RefCell, ops::Range, rc::Rc};

use gpui::{
    AnyElement, App, Bounds, CursorStyle, Element, ElementId, FocusHandle, GlobalElementId,
    HighlightStyle, Hitbox, HitboxBehavior, InspectorElementId, IntoElement, LayoutId, Pixels,
    Point, SharedString, StyledText, Subscription, TextLayout, Window, fill, point,
};
use gpui_kit::base::{self, TextSelectionHandle, TextSelectionRegistration, TextSelectionRun};

use crate::scope::{self, scoped};

/// A piece of the text of a paragraph.
pub(crate) struct Run {
    text: SharedString,
    layout: TextLayout,
    selected: Option<Range<usize>>,
}

pub(crate) type Runs = Rc<RefCell<Vec<Run>>>;

/// A text that belongs to the paragraph around it. Without a paragraph, a person cannot select it.
pub(crate) fn run_text(text: impl Into<SharedString>) -> RunText {
    let text = text.into();
    RunText {
        styled: StyledText::new(text.clone()),
        text,
        run: None,
    }
}

pub(crate) struct RunText {
    text: SharedString,
    styled: StyledText,
    run: Option<(Runs, usize)>,
}

impl RunText {
    /// The ranges are in order and do not overlap.
    pub(crate) fn highlights(mut self, highlights: Vec<(Range<usize>, HighlightStyle)>) -> Self {
        self.styled = self.styled.with_highlights(highlights);
        self
    }
}

impl Element for RunText {
    type RequestLayoutState = ();
    type PrepaintState = ();

    fn id(&self) -> Option<ElementId> {
        None
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector: Option<&InspectorElementId>,
        window: &mut Window,
        cx: &mut App,
    ) -> (LayoutId, ()) {
        self.run = scope::values().runs.map(|runs| {
            let index = runs.borrow().len();
            runs.borrow_mut().push(Run {
                text: self.text.clone(),
                layout: self.styled.layout().clone(),
                selected: None,
            });
            (runs, index)
        });
        self.styled.request_layout(id, inspector, window, cx)
    }

    fn prepaint(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector: Option<&InspectorElementId>,
        bounds: Bounds<Pixels>,
        state: &mut (),
        window: &mut Window,
        cx: &mut App,
    ) {
        self.styled
            .prepaint(id, inspector, bounds, state, window, cx);
    }

    fn paint(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector: Option<&InspectorElementId>,
        bounds: Bounds<Pixels>,
        layout: &mut (),
        prepaint: &mut (),
        window: &mut Window,
        cx: &mut App,
    ) {
        let selected = self
            .run
            .as_ref()
            .and_then(|(runs, index)| runs.borrow().get(*index)?.selected.clone());
        if let Some(range) = selected {
            let selection = base::Theme::global(cx).tokens.colors.selection;
            for area in selected_areas(self.styled.layout(), range) {
                window.paint_quad(fill(area, selection));
            }
        }
        self.styled
            .paint(id, inspector, bounds, layout, prepaint, window, cx);
    }
}

/// One area for each line of the selected text.
fn selected_areas(layout: &TextLayout, range: Range<usize>) -> Vec<Bounds<Pixels>> {
    let (Some(start), Some(end)) = (
        layout.position_for_index(range.start),
        layout.position_for_index(range.end),
    ) else {
        return Vec::new();
    };
    let (bounds, height) = (layout.bounds(), layout.line_height());
    let area = |from: Point<Pixels>, right: Pixels, bottom: Pixels| {
        Bounds::from_corners(from, point(right, bottom))
    };
    if start.y == end.y {
        return vec![area(start, end.x, end.y + height)];
    }
    vec![
        area(start, bounds.right(), start.y + height),
        area(
            point(bounds.left(), start.y + height),
            bounds.right(),
            end.y,
        ),
        area(point(bounds.left(), end.y), end.x, end.y + height),
    ]
}

/// Makes the text in `child` one paragraph that a person can select. The paragraphs of a window form one text.
pub(crate) fn selectable(id: impl Into<ElementId>, child: impl IntoElement) -> Selectable {
    let runs = Runs::default();
    Selectable {
        id: id.into(),
        child: scoped(child, {
            let runs = runs.clone();
            move |values| values.runs = Some(runs.clone())
        })
        .into_any_element(),
        runs,
    }
}

pub(crate) struct Selectable {
    id: ElementId,
    child: AnyElement,
    runs: Runs,
}

struct Participant {
    handle: TextSelectionHandle,
    /// A press on the text takes the focus, so that the window gets the keys to copy.
    focus: FocusHandle,
    _refresh: Subscription,
}

impl Element for Selectable {
    type RequestLayoutState = (TextSelectionHandle, FocusHandle);
    type PrepaintState = Hitbox;

    fn id(&self) -> Option<ElementId> {
        Some(self.id.clone())
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(
        &mut self,
        id: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        window: &mut Window,
        cx: &mut App,
    ) -> (LayoutId, Self::RequestLayoutState) {
        let id = id.expect("the paragraph has an identifier");
        let state = window.with_element_state(id, |participant: Option<Participant>, window| {
            let participant = participant.unwrap_or_else(|| {
                let handle = TextSelectionHandle::new("", cx);
                let focus = cx.focus_handle();
                handle.focus_with(
                    {
                        let focus = focus.clone();
                        move |window, cx| focus.focus(window, cx)
                    },
                    cx,
                );
                Participant {
                    _refresh: handle.refresh_window_on_change(window, cx),
                    handle,
                    focus,
                }
            });
            let state = (participant.handle.clone(), participant.focus.clone());
            (state, participant)
        });
        (self.child.request_layout(window, cx), state)
    }

    fn prepaint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        bounds: Bounds<Pixels>,
        (_, focus): &mut Self::RequestLayoutState,
        window: &mut Window,
        cx: &mut App,
    ) -> Hitbox {
        window.set_focus_handle(focus, cx);
        let hitbox = window.insert_hitbox(bounds, HitboxBehavior::Normal);
        self.child.prepaint(window, cx);
        hitbox
    }

    fn paint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        bounds: Bounds<Pixels>,
        (handle, _): &mut Self::RequestLayoutState,
        hitbox: &mut Hitbox,
        window: &mut Window,
        cx: &mut App,
    ) {
        window.set_cursor_style(CursorStyle::IBeam, hitbox);
        let runs: Vec<TextSelectionRun> = self
            .runs
            .borrow()
            .iter()
            .enumerate()
            .map(|(index, run)| {
                TextSelectionRun::new(run.text.clone(), run.layout.clone(), run.layout.bounds())
                    .with_document_order(index as u64)
            })
            .collect();
        let registration = TextSelectionRegistration::new(hitbox.clone(), bounds)
            .with_text_bounds(runs.iter().map(TextSelectionRun::bounds).collect())
            .with_rendered_element(handle, window, cx)
            .in_paint_order();
        handle.register(registration, window, cx);
        let projection = handle.update_runs(&runs, cx);
        for (run, selected) in self.runs.borrow_mut().iter_mut().zip(projection.ranges()) {
            run.selected = selected.clone();
        }
        self.child.paint(window, cx);
    }
}
