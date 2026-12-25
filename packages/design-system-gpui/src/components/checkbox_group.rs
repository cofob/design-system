use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, FocusHandle, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _,
};

use crate::{
    components::{
        checkbox::Checkbox,
        choice::{Choice, choice_options, options_gap},
        field::{Field, FieldMessage, FieldPlace},
        layout::with_width,
        radio_group::option_id,
        value::{toggled, value},
    },
    focus_target::focus_target,
    scope::{self, scoped},
    theme::{Theme, length},
};

pub(crate) type ValuesHandler = Rc<dyn Fn(&[SharedString], &mut Window, &mut App)>;

/// Selects any of a few options that are all visible.
#[derive(IntoElement)]
pub struct CheckboxGroup {
    id: ElementId,
    label: SharedString,
    description: Option<SharedString>,
    error: Option<SharedString>,
    options: Vec<Choice>,
    value: Option<Vec<SharedString>>,
    default_value: Vec<SharedString>,
    horizontal: bool,
    min_column_width: Option<f32>,
    disabled: bool,
    on_value_change: Option<ValuesHandler>,
    children: Vec<AnyElement>,
    focus_target: Option<FocusHandle>,
}

focus_target!(CheckboxGroup);

impl CheckboxGroup {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            description: None,
            error: None,
            options: Vec::new(),
            value: None,
            default_value: Vec::new(),
            horizontal: false,
            min_column_width: None,
            disabled: false,
            on_value_change: None,
            children: Vec::new(),
            focus_target: None,
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    pub fn options<T: Into<Choice>>(mut self, options: impl IntoIterator<Item = T>) -> Self {
        self.options = options.into_iter().map(Into::into).collect();
        self
    }

    /// Sets the values from outside. Update them in [`CheckboxGroup::on_value_change`].
    pub fn value<T: Into<SharedString>>(mut self, value: impl IntoIterator<Item = T>) -> Self {
        self.value = Some(value.into_iter().map(Into::into).collect());
        self
    }

    /// The first values, when the group keeps them.
    pub fn default_value<T: Into<SharedString>>(
        mut self,
        value: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_value = value.into_iter().map(Into::into).collect();
        self
    }

    /// Puts the options into a row. The default is a column.
    pub fn horizontal(mut self) -> Self {
        self.horizontal = true;
        self
    }

    /// Puts the options into as many columns of this width in pixels as fit.
    pub fn min_column_width(mut self, width: f32) -> Self {
        self.min_column_width = Some(width);
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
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

/// Elements after the options, for example a [`Checkbox`] with its own state.
impl gpui::ParentElement for CheckboxGroup {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for CheckboxGroup {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let disabled = self.disabled || scope::values().disabled;
        let (current, set) = value(&self.id, self.value, || self.default_value, window, cx);
        let current = Rc::new(current);
        let first = self
            .options
            .iter()
            .find(|option| !option.disabled)
            .map(|option| option.value.clone());
        let options = self.options.into_iter().map(|option| {
            let (set, on_value_change) = (set.clone(), self.on_value_change.clone());
            let (current, value) = (current.clone(), option.value.clone());
            Checkbox::new(option_id(&self.id, &option.value), option.text())
                .checked(current.contains(&option.value))
                .disabled(option.disabled)
                .on_checked_change(move |_, window, cx| {
                    let values = toggled(&current, &value);
                    set(values.clone(), cx);
                    if let Some(on_value_change) = &on_value_change {
                        on_value_change(&values, window, cx);
                    }
                })
                .when_some(
                    self.focus_target
                        .as_ref()
                        .filter(|_| first.as_ref() == Some(&option.value)),
                    Checkbox::focus_handle,
                )
                .when_some(option.description, |this, description| {
                    this.description(description)
                })
                .into_any_element()
        });
        let children: Vec<AnyElement> = options.chain(self.children).collect();
        let options = match self.min_column_width {
            Some(column) => {
                let gap = metrics.space_5;
                let line = metrics.font_md.large * metrics.line_height_normal;
                with_width(&self.id, window, cx, |width| {
                    let columns = ((width + gap) / (column + gap)).floor().max(1.) as u16;
                    div()
                        .grid()
                        .grid_cols(columns)
                        .w_full()
                        .gap_x(length(gap))
                        .gap_y(length(options_gap(metrics, line)))
                        .children(children)
                })
            }
            None => choice_options(self.horizontal, children, window, cx),
        };
        let about = self.error.clone().or(self.description.clone());
        let group = div()
            .id(self.id.clone())
            .role(Role::Group)
            .aria_label(self.label.clone())
            .when_some(about, |this, about| this.aria_description(about))
            .child(options);
        Field::new(self.label)
            .id(self.id.clone())
            .group()
            .error(self.error)
            .children(FieldMessage::new(&self.id, None, self.description, &theme))
            .child(scoped(group, move |values| {
                values.field = FieldPlace::Column;
                values.disabled |= disabled;
            }))
    }
}
