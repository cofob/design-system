use cofob_design_system::{
    Align, Card, Container, ContainerSize, Gap, Grid, Heading, HeadingSize, Inline, Justify, Size,
    Stack, Text, TextTone,
};
use gpui::{
    AnyElement, App, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _, Window,
    div, prelude::FluentBuilder as _, rems,
};

/// The title of a page, its actions, and its content.
#[derive(IntoElement)]
pub struct Page {
    title: SharedString,
    before: Option<AnyElement>,
    status: Option<AnyElement>,
    actions: Vec<AnyElement>,
    children: Vec<AnyElement>,
}

impl Page {
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            title: title.into(),
            before: None,
            status: None,
            actions: Vec::new(),
            children: Vec::new(),
        }
    }

    /// Content above the title.
    pub fn before(mut self, before: impl IntoElement) -> Self {
        self.before = Some(before.into_any_element());
        self
    }

    /// Content after the title in the same row.
    pub fn status(mut self, status: Option<impl IntoElement>) -> Self {
        self.status = status.map(IntoElement::into_any_element);
        self
    }

    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.actions.push(action.into_any_element());
        self
    }
}

impl ParentElement for Page {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Page {
    fn render(self, _: &mut Window, _: &mut App) -> impl IntoElement {
        let title = Inline::new()
            .child(Heading::new(self.title).level(1).size(HeadingSize::Lg))
            .children(self.status);
        let row = Inline::new()
            .justify(Justify::Between)
            .child(title)
            .child(Inline::new().gap(Gap::Sm).children(self.actions));
        Container::new().size(ContainerSize::Wide).child(
            Stack::new()
                .py_6()
                .gap(Gap::Lg)
                .child(Stack::new().gap(Gap::Sm).children(self.before).child(row))
                .child(Stack::new().children(self.children)),
        )
    }
}

/// The width of the window in pixels at a zoom of 1.
fn width(window: &Window) -> f32 {
    window.viewport_size().width / window.rem_size() * 16.
}

/// Tells if there is room for panels beside the content.
pub fn is_wide(window: &Window) -> bool {
    width(window) >= 1728.
}

/// The content with panels beside it. In a narrower window, they are under it.
#[derive(IntoElement, Default)]
pub struct Columns {
    side: Vec<AnyElement>,
    children: Vec<AnyElement>,
}

impl Columns {
    pub fn side(mut self, side: impl IntoElement) -> Self {
        self.side.push(side.into_any_element());
        self
    }
}

impl ParentElement for Columns {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Columns {
    fn render(self, window: &mut Window, _: &mut App) -> impl IntoElement {
        let wide = is_wide(window);
        let content = Stack::new().children(self.children);
        if self.side.is_empty() {
            return content.into_any_element();
        }
        let side = Grid::new("side")
            .columns(2)
            .min_column_width(480.)
            .align(Align::Start)
            .children(self.side);
        div()
            .flex()
            .flex_col()
            .w_full()
            .gap_4()
            .child(
                div()
                    .min_w_0()
                    .flex_basis(rems(0.))
                    .flex_grow(5.)
                    .child(content),
            )
            .child(
                div()
                    .min_w_0()
                    .flex_basis(rems(0.))
                    .flex_grow(2.)
                    .when(width(window) >= 2560., |this| this.min_w(rems(61.)))
                    .child(side),
            )
            .map(|this| {
                if wide {
                    this.flex_row()
                } else {
                    this.flex_col()
                }
            })
            .into_any_element()
    }
}

/// A card with a heading.
#[derive(IntoElement)]
pub struct Panel {
    title: SharedString,
    description: Option<SharedString>,
    action: Option<AnyElement>,
    children: Vec<AnyElement>,
}

impl Panel {
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            title: title.into(),
            description: None,
            action: None,
            children: Vec::new(),
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into()).filter(|text: &SharedString| !text.is_empty());
        self
    }

    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.action = Some(action.into_any_element());
        self
    }
}

impl ParentElement for Panel {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Panel {
    fn render(self, _: &mut Window, _: &mut App) -> impl IntoElement {
        let description = self.description.map(small_text);
        let title = Stack::new()
            .gap(Gap::Xs)
            .w_auto()
            .child(Heading::new(self.title).level(2).size(HeadingSize::Sm))
            .children(description);
        Card::new().child(
            Stack::new()
                .child(
                    Inline::new()
                        .justify(Justify::Between)
                        .child(title)
                        .children(self.action),
                )
                .children(self.children),
        )
    }
}

/// A short text next to or below other content.
pub fn small_text(text: impl Into<SharedString>) -> Text {
    Text::new(text.into()).size(Size::Sm).tone(TextTone::Muted)
}
