use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, FocusHandle, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _,
};

use crate::{
    components::{
        button::{Button, ButtonVariant},
        copy::announcement,
        field::{FieldMessage, FieldPlace, field_label},
        layout::with_width,
    },
    icon::Icon,
    icons,
    scope::scoped,
    theme::{Size, Theme, color, length},
};

/// The texts of a [`FieldList`]. They get the name of the row.
#[derive(Clone, Copy)]
pub struct FieldListLabels {
    pub remove: fn(&str) -> String,
    pub removed: fn(&str) -> String,
}

impl Default for FieldListLabels {
    fn default() -> Self {
        Self {
            remove: |row| format!("Remove {row}"),
            removed: |row| format!("Removed {row}"),
        }
    }
}

/// The fields of one row in a [`FieldList`].
pub struct FieldListRow {
    id: ElementId,
    name: SharedString,
    children: Vec<AnyElement>,
}

impl FieldListRow {
    /// The identifier stays the same when other rows change. The name is for screen readers.
    pub fn new(id: impl Into<ElementId>, name: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            children: Vec::new(),
        }
    }
}

impl gpui::ParentElement for FieldListRow {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

type AddHandler = Box<dyn Fn(&mut Window, &mut App)>;
type RemoveHandler = Rc<dyn Fn(usize, &mut Window, &mut App)>;

/// Rows of fields that a person adds and removes. The application has the rows.
#[derive(IntoElement)]
pub struct FieldList {
    id: ElementId,
    label: Option<SharedString>,
    accessibility_label: Option<SharedString>,
    description: Option<SharedString>,
    error: Option<SharedString>,
    rows: Vec<FieldListRow>,
    max: Option<usize>,
    columns: Vec<Option<f32>>,
    add_label: SharedString,
    labels: FieldListLabels,
    on_add: Option<AddHandler>,
    on_remove: Option<RemoveHandler>,
}

impl FieldList {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: None,
            accessibility_label: None,
            description: None,
            error: None,
            rows: Vec::new(),
            max: None,
            columns: Vec::new(),
            add_label: "Add".into(),
            labels: FieldListLabels::default(),
            on_add: None,
            on_remove: None,
        }
    }

    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The name for screen readers. The default is the label.
    pub fn accessibility_label(mut self, label: impl Into<SharedString>) -> Self {
        self.accessibility_label = Some(label.into());
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    pub fn rows(mut self, rows: impl IntoIterator<Item = FieldListRow>) -> Self {
        self.rows.extend(rows);
        self
    }

    /// The add button is off when the list has this number of rows.
    pub fn max(mut self, max: usize) -> Self {
        self.max = Some(max);
        self
    }

    /// The parts of the width for the fields in a wide list. `None` is as wide as the field.
    pub fn columns(mut self, columns: impl IntoIterator<Item = Option<f32>>) -> Self {
        self.columns = columns.into_iter().collect();
        self
    }

    pub fn add_label(mut self, label: impl Into<SharedString>) -> Self {
        self.add_label = label.into();
        self
    }

    pub fn labels(mut self, labels: FieldListLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Adds a row at the end. The first field of the row gets the focus.
    pub fn on_add(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_add = Some(Box::new(handler));
        self
    }

    /// Removes the row with this index.
    pub fn on_remove(mut self, handler: impl Fn(usize, &mut Window, &mut App) + 'static) -> Self {
        self.on_remove = Some(Rc::new(handler));
        self
    }
}

/// A place before a control. [`focus_after`] moves the focus to that control.
fn place(id: ElementId, window: &mut Window, cx: &mut App) -> (FocusHandle, AnyElement) {
    let focus = window
        .use_keyed_state((id, "place"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone();
    let place = div().absolute().track_focus(&focus).into_any_element();
    (focus, place)
}

/// Moves the focus to the first control after a place, when that control is on the screen.
fn focus_after(place: FocusHandle, window: &mut Window) {
    window.on_next_frame(move |window, cx| {
        place.focus(window, cx);
        window.focus_next(cx);
    });
}

#[derive(Default)]
struct Changes {
    /// The number of rows before a person changed it, and the row that was removed.
    pending: Option<(usize, Option<usize>)>,
    message: SharedString,
}

impl RenderOnce for FieldList {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let count = self.rows.len();
        let changes =
            window.use_keyed_state((self.id.clone(), "changes"), cx, |_, _| Changes::default());
        let (add_place, add_marker) = place((self.id.clone(), "add").into(), window, cx);
        let mut starts = Vec::new();
        let mut removes = Vec::new();

        let label_height = metrics.font_md.large * metrics.line_height_normal + metrics.space_1_5;
        let labels = self.labels;
        let rows = self.rows;
        let columns = self.columns;
        let on_remove = self.on_remove;
        let row_ids: Vec<ElementId> = rows.iter().map(|row| row.id.clone()).collect();
        let mut markers = Vec::new();
        for id in &row_ids {
            let (start, start_marker) = place((id.clone(), "start").into(), window, cx);
            let (remove, remove_marker) = place((id.clone(), "remove").into(), window, cx);
            starts.push(start);
            removes.push(remove);
            markers.push((start_marker, remove_marker));
        }

        if let Some((before, removed)) = changes.read(cx).pending
            && before != count
        {
            changes.update(cx, |changes, _| changes.pending = None);
            let target = match (removed, count.checked_sub(1)) {
                (_, None) => add_place,
                (Some(index), Some(last)) => removes[index.min(last)].clone(),
                (None, Some(last)) => starts[last].clone(),
            };
            focus_after(target, window);
        }

        let list = with_width(&self.id, window, cx, |width| {
            let wide = width >= 576.;
            div()
                .flex()
                .flex_col()
                .gap(length(if wide {
                    metrics.space_2
                } else {
                    metrics.space_4
                }))
                .children(rows.into_iter().zip(markers).enumerate().map(
                    |(index, (row, (start, remove)))| {
                        let labels_visible = !wide || index == 0;
                        let fields = row.children.into_iter().enumerate().map(|(column, field)| {
                            let part = columns.get(column).copied().unwrap_or(Some(1.));
                            let field = scoped(field, move |values| {
                                values.field = if labels_visible {
                                    FieldPlace::Column
                                } else {
                                    FieldPlace::NoLabel
                                }
                            });
                            div()
                                .min_w_0()
                                .when(wide, |this| match part {
                                    Some(part) => this.flex_grow(part).flex_basis(length(0.)),
                                    // A control without a label above it is at the line of the others.
                                    None => {
                                        let top = if labels_visible { label_height } else { 0. };
                                        this.flex()
                                            .flex_col()
                                            .flex_none()
                                            .justify_center()
                                            .pt(length(top))
                                            .min_h(length(top + metrics.control_height_md))
                                    }
                                })
                                .child(field)
                        });
                        let (changes, on_remove) = (changes.clone(), on_remove.clone());
                        let name = row.name.clone();
                        let mut button = Button::new(
                            (row.id.clone(), "remove"),
                            SharedString::from((labels.remove)(&row.name)),
                        )
                        .variant(ButtonVariant::Ghost)
                        .start_icon(Icon::new(icons::CROSS).size(metrics.icon_4))
                        .on_click(move |_, window, cx| {
                            changes.update(cx, |changes, _| {
                                changes.pending = Some((count, Some(index)));
                                changes.message = (labels.removed)(&name).into();
                            });
                            if let Some(on_remove) = &on_remove {
                                on_remove(index, window, cx);
                            }
                        });
                        button.look.square = Some((metrics.control_height_md, metrics.radius_md));
                        button.look.text = Some(color(palette.text_muted));
                        div()
                            .id(row.id)
                            .role(Role::Group)
                            .aria_label(row.name)
                            .relative()
                            .flex()
                            .items_start()
                            .gap(length(metrics.space_2))
                            .when(!wide && index > 0, |this| {
                                this.pt(length(metrics.space_4))
                                    .border_t_1()
                                    .border_color(color(palette.border))
                            })
                            .child(start)
                            .child(
                                div()
                                    .flex()
                                    .when(!wide, |this| this.flex_col())
                                    .flex_1()
                                    .min_w_0()
                                    .gap(length(metrics.space_3))
                                    .children(fields),
                            )
                            .child(remove)
                            .child(
                                div()
                                    .flex_none()
                                    .when(labels_visible, |this| this.mt(length(label_height)))
                                    .child(button),
                            )
                    },
                ))
        });

        let on_add = self.on_add;
        let add = Button::new((self.id.clone(), "add-button"), self.add_label)
            .variant(ButtonVariant::Secondary)
            .size(Size::Sm)
            .disabled(self.max.is_some_and(|max| count >= max))
            .on_click({
                let changes = changes.clone();
                move |_, window, cx| {
                    changes.update(cx, |changes, _| {
                        changes.pending = Some((count, None));
                        changes.message = SharedString::default();
                    });
                    if let Some(on_add) = &on_add {
                        on_add(window, cx);
                    }
                }
            });
        let about = self.error.clone().or(self.description.clone());
        div()
            .id((self.id.clone(), "group"))
            .role(Role::Group)
            .when_some(
                self.accessibility_label.or(self.label.clone()),
                |this, label| this.aria_label(label),
            )
            .when_some(about, |this, about| this.aria_description(about))
            .relative()
            .flex()
            .flex_col()
            .items_start()
            .w_full()
            .gap(length(metrics.space_3))
            .children(self.label.map(|label| field_label(label, false, &theme)))
            .children(FieldMessage::new(&self.id, None, self.description, &theme))
            .children(FieldMessage::new(&self.id, self.error, None, &theme))
            .when(count > 0, |this| this.child(list.w_full()))
            .child(add_marker)
            .child(add)
            .child(announcement(
                (self.id, "message").into(),
                changes.read(cx).message.clone(),
            ))
    }
}
