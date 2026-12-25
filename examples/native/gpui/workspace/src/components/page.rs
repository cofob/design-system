use cofob_design_system::{
    Container, ContainerSize, Gap, Heading, HeadingSize, Inline, Justify, ScrollArea, Stack,
};
use gpui::{
    AnyElement, App, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _, Window,
};

/// The title of a page, its action, and its content. It fills its parent and scrolls.
#[derive(IntoElement)]
pub struct Page {
    title: SharedString,
    size: ContainerSize,
    gap: Gap,
    action: Option<AnyElement>,
    children: Vec<AnyElement>,
}

impl Page {
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            title: title.into(),
            size: ContainerSize::Wide,
            gap: Gap::Md,
            action: None,
            children: Vec::new(),
        }
    }

    pub fn size(mut self, size: ContainerSize) -> Self {
        self.size = size;
        self
    }

    pub fn gap(mut self, gap: Gap) -> Self {
        self.gap = gap;
        self
    }

    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.action = Some(action.into_any_element());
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
            .justify(Justify::Between)
            .child(Heading::new(self.title).level(1).size(HeadingSize::Xl))
            .children(self.action);
        ScrollArea::new("page").child(
            Container::new().size(self.size).child(
                Stack::new()
                    .py_6()
                    .gap(self.gap)
                    .child(title)
                    .children(self.children),
            ),
        )
    }
}
