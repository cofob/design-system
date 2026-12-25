use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _,
    Window, div,
};

use crate::{
    components::{
        checkbox_group::ValuesHandler,
        disclosure::section,
        value::{toggled, value},
    },
    theme::{Theme, color},
};

/// An item of an [`Accordion`].
pub struct AccordionItem {
    id: SharedString,
    heading: SharedString,
    children: Vec<AnyElement>,
}

impl AccordionItem {
    pub fn new(id: impl Into<SharedString>, heading: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            heading: heading.into(),
            children: Vec::new(),
        }
    }
}

impl ParentElement for AccordionItem {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

/// Headings with content that a person can show and hide.
#[derive(IntoElement)]
pub struct Accordion {
    id: ElementId,
    items: Vec<AccordionItem>,
    value: Option<Vec<SharedString>>,
    default_value: Vec<SharedString>,
    multiple: bool,
    on_value_change: Option<ValuesHandler>,
}

impl Accordion {
    pub fn new(id: impl Into<ElementId>, items: impl IntoIterator<Item = AccordionItem>) -> Self {
        Self {
            id: id.into(),
            items: items.into_iter().collect(),
            value: None,
            default_value: Vec::new(),
            multiple: false,
            on_value_change: None,
        }
    }

    /// The open items. Without this value, the component keeps its own state.
    pub fn value<T: Into<SharedString>>(mut self, value: impl IntoIterator<Item = T>) -> Self {
        self.value = Some(value.into_iter().map(Into::into).collect());
        self
    }

    pub fn default_value<T: Into<SharedString>>(
        mut self,
        value: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_value = value.into_iter().map(Into::into).collect();
        self
    }

    /// Several items can be open.
    pub fn multiple(mut self, multiple: bool) -> Self {
        self.multiple = multiple;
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

impl RenderOnce for Accordion {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let border = color(theme.palette.border);
        let (open, set_open) = value(&self.id, self.value, || self.default_value, window, cx);
        let multiple = self.multiple;
        let items: Vec<_> = self
            .items
            .into_iter()
            .map(|item| {
                let is_open = open.contains(&item.id);
                let next = if multiple {
                    toggled(&open, &item.id)
                } else if is_open {
                    Vec::new()
                } else {
                    vec![item.id.clone()]
                };
                let (set_open, on_value_change) = (set_open.clone(), self.on_value_change.clone());
                let content = section(
                    (self.id.clone(), item.id.to_string()).into(),
                    item.heading,
                    None,
                    is_open,
                    true,
                    theme.metrics.space_4,
                    item.children,
                    move |window, cx| {
                        set_open(next.clone(), cx);
                        if let Some(on_value_change) = &on_value_change {
                            on_value_change(&next, window, cx);
                        }
                    },
                    window,
                    cx,
                );
                div().border_b_1().border_color(border).child(content)
            })
            .collect();
        div()
            .w_full()
            .min_w_0()
            .border_t_1()
            .border_color(border)
            .children(items)
    }
}
