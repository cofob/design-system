use std::rc::Rc;

use gpui::{
    AnyElement, App, ClickEvent, Div, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    Length, ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, px,
};
use gpui_kit::base;

use crate::{
    Icon,
    components::{
        rows_area::{RenderRow, RowsArea, all_rows, is_lazy, rows_area},
        scroll_area::{inner_ring, keyboard_scroll},
        text_flow::{TextPart, line},
    },
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_MEDIUM,
};

/// The lines around the rows of a [`List`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ListVariant {
    Plain,
    #[default]
    Divided,
    Bordered,
}

type OpenHandler = Box<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// A row of a [`List`].
pub struct ListItem {
    id: ElementId,
    title: TextPart,
    description: Option<TextPart>,
    leading: Option<AnyElement>,
    icon: Option<Box<Icon>>,
    trailing: Option<TextPart>,
    href: Option<SharedString>,
    on_click: Option<OpenHandler>,
}

impl ListItem {
    /// The title is a text, or a small element such as a [`crate::Highlight`].
    pub fn new(id: impl Into<ElementId>, title: impl Into<TextPart>) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            description: None,
            leading: None,
            icon: None,
            trailing: None,
            href: None,
            on_click: None,
        }
    }

    pub fn description(mut self, description: impl Into<TextPart>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// An icon before the title.
    pub fn icon(mut self, icon: Icon) -> Self {
        self.icon = Some(Box::new(icon));
        self
    }

    /// An element before the title, such as an avatar.
    pub fn leading(mut self, leading: impl IntoElement) -> Self {
        self.leading = Some(leading.into_any_element());
        self
    }

    /// A value, a badge, or buttons at the end of the row.
    pub fn trailing(mut self, trailing: impl Into<TextPart>) -> Self {
        self.trailing = Some(trailing.into());
        self
    }

    /// Makes the row a link that opens this address.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    /// Makes the row a link. The handler replaces the address.
    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Box::new(handler));
        self
    }
}

type RenderItem = Rc<dyn Fn(usize, &mut Window, &mut App) -> ListItem>;

enum Items {
    All(Vec<ListItem>),
    Lazy(usize, RenderItem),
}

/// Rows with a title, a description, and an element at the end.
#[derive(IntoElement)]
pub struct List {
    id: ElementId,
    label: Option<SharedString>,
    items: Items,
    variant: ListVariant,
    max_height: Option<Length>,
}

impl List {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: None,
            items: Items::All(Vec::new()),
            variant: ListVariant::default(),
            max_height: None,
        }
    }

    /// The name for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    pub fn items(mut self, items: impl IntoIterator<Item = ListItem>) -> Self {
        self.items = Items::All(items.into_iter().collect());
        self
    }

    /// Items that render when they become visible. The list also needs [`List::max_height`].
    pub fn rows(
        mut self,
        count: usize,
        item: impl Fn(usize, &mut Window, &mut App) -> ListItem + 'static,
    ) -> Self {
        self.items = Items::Lazy(count, Rc::new(item));
        self
    }

    pub fn variant(mut self, variant: ListVariant) -> Self {
        self.variant = variant;
        self
    }

    /// The list scrolls if it is higher.
    pub fn max_height(mut self, height: impl Into<Length>) -> Self {
        self.max_height = Some(height.into());
        self
    }
}

fn row(
    list: &ElementId,
    variant: ListVariant,
    item: ListItem,
    (index, count): (usize, usize),
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let bordered = variant == ListVariant::Bordered;
    let link = item.href.is_some() || item.on_click.is_some();
    let id = ElementId::from((list.clone(), item.id.to_string()));
    let title = div()
        .min_w_0()
        .max_w_full()
        .font_weight(FontWeight(FONT_WEIGHT_MEDIUM));
    let group = SharedString::from(id.to_string());
    let mut cover = None;
    let title = if link {
        let focus = window
            .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let (href, on_click) = (item.href, item.on_click);
        let radius = length(if bordered {
            metrics.radius_lg
        } else {
            metrics.radius_sm
        });
        let surface = base::Button::new((id.clone(), "link"))
            .role(Role::Link)
            .track_focus(&focus)
            .accessibility_label(item.title.label.clone())
            .size_full()
            .cursor_pointer()
            .on_click(move |event, window, cx| {
                if let Some(on_click) = &on_click {
                    on_click(event, window, cx);
                } else if let Some(href) = &href {
                    cx.open_url(href);
                }
            });
        // The link fills the row, below the buttons at the end.
        cover = Some(div().absolute().inset_0().child(focus_ring(
            surface,
            focus_visible(&focus, window),
            radius,
            &theme,
        )));
        let hover = color(palette.accent_hover);
        title
            .text_color(color(palette.accent))
            .group_hover(group.clone(), move |style| {
                style.text_color(hover).underline()
            })
            .map(|this| match item.title.element {
                Some(element) => this.child(element),
                None => this.child(item.title.label),
            })
            .into_any_element()
    } else {
        title
            .text_color(color(palette.text_strong))
            .map(|this| match item.title.element {
                Some(element) => this.child(element),
                None => this.child(gpui::Text::new("title".into(), item.title.label)),
            })
            .into_any_element()
    };
    let padding = length(if variant == ListVariant::Plain {
        metrics.space_2
    } else {
        metrics.space_3
    });
    let gap = length(metrics.space_3);
    let icon = item
        .icon
        .map(|icon| icon.size(metrics.icon_5).into_any_element());
    let leading = icon.or(item.leading);
    let flow = |element: Div| element.flex().items_center();
    flow(div())
        .id(id)
        .group(group)
        .role(Role::ListItem)
        .aria_position_in_set(index)
        .aria_size_of_set(count)
        .relative()
        .w_full()
        .gap(gap)
        .py(padding)
        .when(bordered, |this| this.px(length(metrics.space_4)))
        .when(index > 0 && variant != ListVariant::Plain, |this| {
            this.border_t_1().border_color(color(palette.border))
        })
        .children(cover)
        .children(leading.map(|leading| {
            flow(div())
                .flex_none()
                .text_color(color(palette.text_muted))
                .child(leading)
        }))
        .child(
            div()
                .flex_1()
                .min_w_0()
                .child(title)
                .children(item.description.map(|description| {
                    line(
                        "description",
                        div()
                            .text_size(theme.font_size(metrics.font_sm, window))
                            .text_color(color(palette.text_muted)),
                        description,
                    )
                })),
        )
        .children(item.trailing.map(|trailing| {
            line(
                "trailing",
                div()
                    .flex_none()
                    .relative()
                    // A click at the end does not open the item.
                    .occlude()
                    .text_color(color(palette.text_muted)),
                trailing,
            )
        }))
        .into_any_element()
}

impl RenderOnce for List {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let variant = self.variant;
        let mut lazy = false;
        let rows = match self.items {
            Items::All(items) => {
                let count = items.len();
                let rows = items
                    .into_iter()
                    .enumerate()
                    .map(|(index, item)| row(&self.id, variant, item, (index, count), window, cx))
                    .collect();
                all_rows(&self.id, rows, self.max_height, window, cx)
            }
            Items::Lazy(count, render) => {
                lazy = is_lazy(count, self.max_height);
                let id = self.id.clone();
                let render: RenderRow = Rc::new(move |index, window, cx| {
                    let item = render(index, window, cx);
                    row(&id, variant, item, (index, count), window, cx)
                });
                rows_area(&self.id, count, self.max_height, render, window, cx)
            }
        };
        let scroller = RowsArea::state(&self.id, window, cx)
            .read(cx)
            .scroller(lazy);
        let list = div().id(self.id.clone());
        let mut ring = None;
        let list = if self.max_height.is_some() {
            let radius = if variant == ListVariant::Bordered {
                theme.metrics.radius_lg
            } else {
                0.
            };
            ring = inner_ring(&self.id, radius, &theme, window, cx);
            keyboard_scroll(list, &self.id, scroller, window, cx)
        } else {
            list
        };
        list.role(Role::List)
            .relative()
            .when_some(self.label, |this, label| this.aria_label(label))
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .when_some(self.max_height, |this, height| {
                if lazy {
                    this.h(height)
                } else {
                    this.max_h(height)
                }
            })
            .when(variant == ListVariant::Bordered, |this| {
                this.border(px(1.))
                    .border_color(color(theme.palette.border))
                    .rounded(length(theme.metrics.radius_lg))
            })
            .child(rows)
            .children(ring)
    }
}
