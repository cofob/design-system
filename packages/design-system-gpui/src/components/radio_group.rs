use std::rc::Rc;

use gpui::{
    AnyElement, App, Axis, ElementId, FocusHandle, IntoElement, ParentElement as _, RenderOnce,
    SharedString, StatefulInteractiveElement as _, Window, prelude::FluentBuilder as _,
};
use gpui_kit::base;

use crate::{
    components::{
        choice::{Choice, choice_options},
        field::{Field, FieldMessage, FieldPlace},
        radio::Radio,
        value::value,
    },
    focus_target::focus_target,
    scope::{self, scoped},
    theme::Theme,
};

pub(crate) type ValueHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// Selects one of a few options that are all visible.
#[derive(IntoElement)]
pub struct RadioGroup {
    id: ElementId,
    label: SharedString,
    description: Option<SharedString>,
    error: Option<SharedString>,
    options: Vec<Choice>,
    value: Option<SharedString>,
    default_value: SharedString,
    horizontal: bool,
    disabled: bool,
    on_value_change: Option<ValueHandler>,
    children: Vec<AnyElement>,
    focus_target: Option<FocusHandle>,
}

focus_target!(RadioGroup);

impl RadioGroup {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            description: None,
            error: None,
            options: Vec::new(),
            value: None,
            default_value: SharedString::default(),
            horizontal: false,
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

    /// Sets the value from outside. Update it in [`RadioGroup::on_value_change`].
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The first value, when the group keeps it.
    pub fn default_value(mut self, value: impl Into<SharedString>) -> Self {
        self.default_value = value.into();
        self
    }

    /// Puts the options into a row. The default is a column.
    pub fn horizontal(mut self) -> Self {
        self.horizontal = true;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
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

/// Elements after the options, for example a [`Radio`] with its own state.
impl gpui::ParentElement for RadioGroup {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for RadioGroup {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let disabled = self.disabled || scope::values().disabled;
        let (current, set) = value(&self.id, self.value, || self.default_value, window, cx);
        let size = self.options.len();
        let first = self
            .options
            .iter()
            .filter(|option| !option.disabled)
            .min_by_key(|option| option.value != current)
            .map(|option| option.value.clone());
        let options = self.options.into_iter().map(|option| {
            let (set, on_value_change) = (set.clone(), self.on_value_change.clone());
            let value = option.value.clone();
            Radio::new(option_id(&self.id, &option.value), option.text())
                .checked(option.value == current)
                .disabled(option.disabled)
                .on_checked_change(move |_, window, cx| {
                    set(value.clone(), cx);
                    if let Some(on_value_change) = &on_value_change {
                        on_value_change(&value, window, cx);
                    }
                })
                .when_some(
                    self.focus_target
                        .as_ref()
                        .filter(|_| first.as_ref() == Some(&option.value)),
                    Radio::focus_handle,
                )
                .when_some(option.description, |this, description| {
                    this.description(description)
                })
                .into_any_element()
        });
        let children = options.chain(self.children).collect();
        let about = self.error.clone().or(self.description.clone());
        let group = base::RadioGroup::new(self.id.clone())
            .axis(if self.horizontal {
                Axis::Horizontal
            } else {
                Axis::Vertical
            })
            .aria_label(self.label.clone())
            .when(size > 0, |this| this.aria_size_of_set(size))
            .when_some(about, |this, about| this.aria_description(about))
            .child(choice_options(self.horizontal, children, window, cx));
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

/// The identifier of an option in a group.
pub(crate) fn option_id(group: &ElementId, value: &SharedString) -> ElementId {
    ElementId::NamedChild(std::sync::Arc::new(group.clone()), value.clone())
}
