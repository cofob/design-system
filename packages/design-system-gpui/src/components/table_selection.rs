use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement, RenderOnce,
    Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, accesskit::Live, div,
};

use crate::{
    Checkbox,
    components::{checkbox_group::ValuesHandler, value::value},
    scope::{self, scoped},
    theme::{Theme, length},
};

/// The selection that a [`TableCheckbox`] shows and changes.
pub(crate) struct Selection {
    rows: Vec<SharedString>,
    value: Vec<SharedString>,
    set: ValuesHandler,
}

/// Keeps the selected rows of the [`crate::Table`] in it.
#[derive(IntoElement)]
pub struct TableSelection {
    id: ElementId,
    rows: Vec<SharedString>,
    value: Option<Vec<SharedString>>,
    default_value: Vec<SharedString>,
    selected_label: SharedString,
    on_value_change: Option<ValuesHandler>,
    children: Vec<AnyElement>,
}

impl TableSelection {
    /// The rows are the identifiers of all rows that can be selected.
    pub fn new<T: Into<SharedString>>(
        id: impl Into<ElementId>,
        rows: impl IntoIterator<Item = T>,
    ) -> Self {
        Self {
            id: id.into(),
            rows: rows.into_iter().map(Into::into).collect(),
            value: None,
            default_value: Vec::new(),
            selected_label: "Rows selected".into(),
            on_value_change: None,
            children: Vec::new(),
        }
    }

    /// Sets the selected rows from outside. Update them in [`TableSelection::on_value_change`].
    pub fn value<T: Into<SharedString>>(mut self, value: impl IntoIterator<Item = T>) -> Self {
        self.value = Some(value.into_iter().map(Into::into).collect());
        self
    }

    /// The first selected rows, when the component keeps them.
    pub fn default_value<T: Into<SharedString>>(
        mut self,
        value: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_value = value.into_iter().map(Into::into).collect();
        self
    }

    /// The text before the number that screen readers read after a change. The default is "Rows selected".
    pub fn selected_label(mut self, label: impl Into<SharedString>) -> Self {
        self.selected_label = label.into();
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(&[SharedString], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }
}

impl ParentElement for TableSelection {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for TableSelection {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (value, set) = value(&self.id, self.value, || self.default_value, window, cx);
        // Only changes are announced.
        let changed = window.use_keyed_state((self.id.clone(), "changed"), cx, |_, _| false);
        let status = if *changed.read(cx) {
            format!("{}: {}", self.selected_label, value.len())
        } else {
            String::new()
        };
        let on_value_change = self.on_value_change;
        let selection = Rc::new(Selection {
            rows: self.rows,
            value,
            set: Rc::new(move |value, window, cx| {
                changed.write(cx, true);
                set(value.to_vec(), cx);
                if let Some(on_value_change) = &on_value_change {
                    on_value_change(value, window, cx);
                }
            }),
        });
        let content = div()
            .id(self.id)
            .relative()
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .gap(length(theme.metrics.space_3))
            .children(self.children)
            .child(
                div()
                    .id("status")
                    .absolute()
                    .role(Role::Status)
                    .aria_value(status)
                    .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite)),
            );
        scoped(content, move |values| {
            values.selection = Some(selection.clone());
        })
    }
}

/// Selects a row or all rows of the [`crate::Table`] in a [`TableSelection`].
#[derive(IntoElement)]
pub struct TableCheckbox {
    pub(super) label: SharedString,
    row: Option<SharedString>,
    disabled: bool,
}

impl TableCheckbox {
    /// The label is the name for screen readers.
    pub fn new(row: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            row: Some(row.into()),
            disabled: false,
        }
    }

    /// A checkbox for the header that selects all rows.
    pub fn all(label: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            row: None,
            disabled: false,
        }
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Whether the row of this checkbox is selected.
    pub(crate) fn is_selected(&self) -> bool {
        self.row.as_ref().is_some_and(|row| {
            scope::values()
                .selection
                .is_some_and(|selection| selection.value.contains(row))
        })
    }
}

impl RenderOnce for TableCheckbox {
    fn render(self, _: &mut Window, _: &mut App) -> impl IntoElement {
        let selection = scope::values()
            .selection
            .expect("a TableCheckbox is in a TableSelection");
        let ids = self
            .row
            .clone()
            .map_or_else(|| selection.rows.clone(), |row| vec![row]);
        let selected = ids.iter().filter(|id| selection.value.contains(id)).count();
        let checked = selected > 0 && selected == ids.len();
        let id = self.row.map_or(ElementId::from("select-all"), |row| {
            ElementId::Name(format!("select-{row}").into())
        });
        Checkbox::new(id, "")
            .accessibility_label(self.label)
            .checked(checked)
            .indeterminate(selected > 0 && !checked)
            .disabled(self.disabled || ids.is_empty())
            .on_checked_change(move |checked, window, cx| {
                let mut value: Vec<SharedString> = selection
                    .value
                    .iter()
                    .filter(|id| !ids.contains(id))
                    .cloned()
                    .collect();
                if checked {
                    value.extend(ids.iter().cloned());
                }
                (selection.set)(&value, window, cx);
            })
    }
}
