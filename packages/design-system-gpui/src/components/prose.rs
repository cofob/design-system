use std::{cell::Cell, rc::Rc};

use gpui::{
    AnyElement, App, Div, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, Pixels, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, TextAlign, Window, div, prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base;

use crate::{
    Icon,
    components::{
        code_block::{CodeText, code_area},
        contents::ContentsTracker,
        scroll_area::side_scroll,
        selectable::selectable,
        table::{Table, TableCell, TableColumn, TableRow},
        text_flow::{TextPart, flow, label, paragraph},
    },
    icons,
    scope::scoped,
    theme::{Theme, color, length},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};

/// The longest line of a [`Prose`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ProseSize {
    /// For articles.
    #[default]
    Narrow,
    /// The width of the content of a page. For articles with wide tables or code.
    Default,
    /// The width of the parent.
    Full,
}

/// A paragraph with links, code, and other small elements.
#[derive(Default)]
pub struct ProseText(pub(crate) Vec<TextPart>);

impl ProseText {
    pub fn new(text: impl Into<TextPart>) -> Self {
        Self(vec![text.into()])
    }

    /// Adds text, a [`crate::Link`], a [`crate::Code`], or a [`crate::Kbd`].
    pub fn child(mut self, part: impl Into<TextPart>) -> Self {
        self.0.push(part.into());
        self
    }
}

impl<T: Into<TextPart>> From<T> for ProseText {
    fn from(text: T) -> Self {
        Self::new(text)
    }
}

/// A list in a [`Prose`].
#[derive(Default)]
pub struct ProseList {
    /// The number of the first item. A list without it has bullets.
    pub(crate) start: Option<usize>,
    pub(crate) items: Vec<ProseItem>,
    /// The items have more space between them.
    pub(crate) loose: bool,
}

impl ProseList {
    pub fn bulleted() -> Self {
        Self::default()
    }

    pub fn numbered() -> Self {
        Self::default().start(1)
    }

    /// The number of the first item.
    pub fn start(mut self, number: usize) -> Self {
        self.start = Some(number);
        self
    }

    pub fn item(mut self, item: impl Into<ProseItem>) -> Self {
        self.items.push(item.into());
        self
    }
}

/// An item of a [`ProseList`].
#[derive(Default)]
pub struct ProseItem {
    pub(crate) blocks: Vec<Block>,
    /// Whether the task is done, and the label of its box.
    pub(crate) task: Option<(bool, SharedString)>,
}

impl ProseItem {
    pub fn new(text: impl Into<ProseText>) -> Self {
        Self {
            blocks: vec![Block::Paragraph(text.into())],
            task: None,
        }
    }

    /// Shows a box in the place of the bullet.
    pub fn task(mut self, done: bool) -> Self {
        let label = if done { "Completed" } else { "Not completed" };
        self.task = Some((done, label.into()));
        self
    }

    pub fn list(mut self, list: ProseList) -> Self {
        self.blocks.push(Block::List(list));
        self
    }
}

impl<T: Into<ProseText>> From<T> for ProseItem {
    fn from(text: T) -> Self {
        Self::new(text)
    }
}

/// How a column of a table is aligned.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[cfg_attr(not(feature = "markdown"), expect(dead_code))]
pub(crate) enum ColumnAlign {
    #[default]
    Start,
    Center,
    End,
}

/// A part of a text.
pub(crate) enum Block {
    Heading {
        level: usize,
        text: ProseText,
        id: Option<SharedString>,
    },
    Paragraph(ProseText),
    List(ProseList),
    Quote(Vec<Block>),
    Code(SharedString),
    Table {
        label: SharedString,
        columns: Vec<(ProseText, ColumnAlign)>,
        rows: Vec<Vec<ProseText>>,
    },
    Terms(Vec<(ProseText, ProseText)>),
    Rule,
    Element(AnyElement),
    #[cfg_attr(not(feature = "markdown"), expect(dead_code))]
    Footnotes(SharedString, ProseList),
}

/// The differences between a [`Prose`] and a `Markdown`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum ProseLook {
    Prose,
    Markdown,
}

/// An article or another long text.
#[derive(IntoElement)]
pub struct Prose {
    id: ElementId,
    size: ProseSize,
    readable_text: bool,
    tracker: Option<ContentsTracker>,
    blocks: Vec<Block>,
}

impl Prose {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            size: ProseSize::default(),
            readable_text: false,
            tracker: None,
            blocks: Vec::new(),
        }
    }

    pub fn size(mut self, size: ProseSize) -> Self {
        self.size = size;
        self
    }

    /// Limits the length of the lines of text, but not the width of code and tables.
    pub fn readable_text(mut self, readable: bool) -> Self {
        self.readable_text = readable;
        self
    }

    /// Tells a [`crate::TableOfContents`] the places of the sections.
    pub fn tracker(mut self, tracker: &ContentsTracker) -> Self {
        self.tracker = Some(tracker.clone());
        self
    }

    /// The level is from 1 to 6.
    pub fn heading(mut self, level: usize, text: impl Into<ProseText>) -> Self {
        self.blocks.push(Block::Heading {
            level: level.clamp(1, 6),
            text: text.into(),
            id: None,
        });
        self
    }

    /// A heading that a [`crate::TableOfContents`] can link to.
    pub fn section(
        mut self,
        id: impl Into<SharedString>,
        level: usize,
        text: impl Into<ProseText>,
    ) -> Self {
        self.blocks.push(Block::Heading {
            level: level.clamp(1, 6),
            text: text.into(),
            id: Some(id.into()),
        });
        self
    }

    pub fn paragraph(mut self, text: impl Into<ProseText>) -> Self {
        self.blocks.push(Block::Paragraph(text.into()));
        self
    }

    pub fn list(mut self, list: ProseList) -> Self {
        self.blocks.push(Block::List(list));
        self
    }

    pub fn quote(mut self, text: impl Into<ProseText>) -> Self {
        self.blocks
            .push(Block::Quote(vec![Block::Paragraph(text.into())]));
        self
    }

    pub fn code(mut self, code: impl Into<SharedString>) -> Self {
        self.blocks.push(Block::Code(code.into()));
        self
    }

    /// `label` is the name for screen readers.
    pub fn table<C: Into<ProseText>>(
        mut self,
        label: impl Into<SharedString>,
        columns: impl IntoIterator<Item = C>,
        rows: impl IntoIterator<Item: IntoIterator<Item: Into<ProseText>>>,
    ) -> Self {
        self.blocks.push(Block::Table {
            label: label.into(),
            columns: columns
                .into_iter()
                .map(|column| (column.into(), ColumnAlign::Start))
                .collect(),
            rows: rows
                .into_iter()
                .map(|row| row.into_iter().map(Into::into).collect())
                .collect(),
        });
        self
    }

    /// Terms and their descriptions.
    pub fn terms<T: Into<ProseText>, D: Into<ProseText>>(
        mut self,
        terms: impl IntoIterator<Item = (T, D)>,
    ) -> Self {
        let terms = terms.into_iter();
        self.blocks.push(Block::Terms(
            terms
                .map(|(term, description)| (term.into(), description.into()))
                .collect(),
        ));
        self
    }

    pub fn rule(mut self) -> Self {
        self.blocks.push(Block::Rule);
        self
    }

    /// Any other component between the paragraphs.
    pub fn child(mut self, element: impl IntoElement) -> Self {
        self.blocks.push(Block::Element(element.into_any_element()));
        self
    }
}

impl RenderOnce for Prose {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let writer = Writer::new(
            self.id,
            ProseLook::Prose,
            self.readable_text,
            self.tracker,
            window,
            cx,
        );
        writer.document(self.size, self.blocks, window, cx)
    }
}

/// The width of the text on one line, and the width of its longest word.
fn text_width(
    parts: &[TextPart],
    size: Pixels,
    weight: f32,
    window: &Window,
    cx: &App,
) -> (Pixels, Pixels) {
    let mut style = window.text_style();
    style.font_weight = FontWeight(weight);
    let mono = base::Theme::global(cx).tokens.typography.mono.clone();
    let width = |text: &str, element: bool| {
        let text = text.replace('\n', " ");
        let mut style = style.clone();
        if element {
            style.font_family = mono.clone();
        }
        let size = if element { size * 0.9 } else { size };
        let run = style.to_run(text.len());
        let line = window
            .text_system()
            .shape_line(text.into(), size, &[run], None);
        // The space at the sides of code, and a part of a pixel.
        line.width + if element { px(12.) } else { px(1.) }
    };
    let mut full = px(0.);
    let mut longest = px(0.);
    for part in parts {
        let element = part.element.is_some();
        full += width(&part.label, element);
        let word = part.label.split_whitespace().max_by_key(|word| word.len());
        longest = longest.max(width(word.unwrap_or_default(), element));
    }
    (full, longest)
}

/// Draws the parts of a text.
#[derive(Clone)]
pub(crate) struct Writer {
    id: ElementId,
    /// The number of the areas that scroll.
    areas: Rc<Cell<usize>>,
    look: ProseLook,
    theme: Theme,
    readable_text: bool,
    tracker: Option<ContentsTracker>,
    quote: Option<QuoteMap>,
    /// The size of the text.
    em: Pixels,
}

/// Draws the content of a quotation.
type QuoteMap = Rc<dyn Fn(AnyElement, &mut Window, &mut App) -> AnyElement>;

impl Writer {
    pub(crate) fn new(
        id: ElementId,
        look: ProseLook,
        readable_text: bool,
        tracker: Option<ContentsTracker>,
        window: &Window,
        cx: &App,
    ) -> Self {
        let theme = Theme::current(window, cx);
        let size = theme.font_size(theme.metrics.font_md, window);
        Self {
            id,
            areas: Rc::default(),
            look,
            theme,
            readable_text,
            tracker,
            quote: None,
            em: size.to_pixels(window.rem_size()),
        }
    }

    #[cfg(feature = "markdown")]
    pub(crate) fn quote(mut self, quote: Option<QuoteMap>) -> Self {
        self.quote = quote;
        self
    }

    fn area_id(&self) -> ElementId {
        let index = self.areas.get();
        self.areas.set(index + 1);
        (self.id.clone(), format!("area-{index}")).into()
    }

    pub(crate) fn document(
        &self,
        size: ProseSize,
        blocks: Vec<Block>,
        window: &mut Window,
        cx: &mut App,
    ) -> impl IntoElement + use<> {
        let metrics = self.theme.metrics;
        let document = div()
            .id(self.id.clone())
            .role(Role::Article)
            .w_full()
            .min_w_0()
            .map(|this| match size {
                ProseSize::Narrow => this.max_w(length(768.)),
                ProseSize::Default => this.max_w(length(1152.)),
                ProseSize::Full => this,
            })
            .text_size(self.em)
            .line_height(relative(metrics.line_height_normal + 0.15))
            .text_color(color(self.theme.palette.text))
            .children(self.blocks(blocks, 0, window, cx));
        scoped(document, |values| values.prose = true)
    }

    fn space(&self, token: f32, window: &Window) -> Pixels {
        length(token).to_pixels(window.rem_size())
    }

    fn heading_size(&self, level: usize, window: &Window) -> Pixels {
        let metrics = self.theme.metrics;
        let size = match (self.look, level) {
            (_, 1) => metrics.font_3xl,
            (_, 2) => metrics.font_2xl,
            (_, 3) => metrics.font_xl,
            (_, 4) | (ProseLook::Markdown, _) => metrics.font_lg,
            (_, 5) => metrics.font_md,
            _ => metrics.font_sm,
        };
        self.theme
            .font_size(size, window)
            .to_pixels(window.rem_size())
    }

    /// The space above and below a block. The larger space of two neighbors counts.
    fn margins(&self, block: &Block, depth: usize, window: &Window) -> (Pixels, Pixels) {
        let metrics = self.theme.metrics;
        let same = |space: Pixels| (space, space);
        let markdown = self.look == ProseLook::Markdown;
        match block {
            Block::Heading { .. } if markdown => (
                self.space(metrics.space_8, window),
                self.space(metrics.space_3, window),
            ),
            Block::Heading { level, .. } => {
                let size = self.heading_size(*level, window);
                (size * 1.5, size * 0.5)
            }
            Block::Rule | Block::Footnotes(..) if markdown => {
                same(self.space(metrics.space_8, window))
            }
            Block::Rule => same(self.em * 2.),
            Block::Element(_) | Block::Table { .. } if markdown => {
                same(self.space(metrics.space_4, window))
            }
            Block::Element(_) => same(self.em * 1.5),
            _ if depth > 0 => same(self.em * 0.375),
            _ => same(self.em),
        }
    }

    /// `depth` is the number of the lists around the blocks.
    fn blocks(
        &self,
        blocks: Vec<Block>,
        depth: usize,
        window: &mut Window,
        cx: &mut App,
    ) -> Vec<AnyElement> {
        let mut last = None;
        blocks
            .into_iter()
            .enumerate()
            .map(|(index, block)| {
                let (above, below) = self.margins(&block, depth, window);
                let space = last.map_or(px(0.), |last: Pixels| last.max(above));
                last = Some(below);
                let limited = self.readable_text
                    && matches!(
                        block,
                        Block::Paragraph(_) | Block::List(_) | Block::Terms(_) | Block::Quote(_)
                    );
                div()
                    .id(("block", index))
                    .w_full()
                    .min_w_0()
                    .mt(space)
                    .when(limited, |this| this.max_w(self.em * 38.))
                    .child(self.block(block, depth, window, cx))
                    .into_any_element()
            })
            .collect()
    }

    fn block(&self, block: Block, depth: usize, window: &mut Window, cx: &mut App) -> AnyElement {
        let (palette, metrics) = (self.theme.palette, self.theme.metrics);
        match block {
            Block::Heading { level, text, id } => self.heading(level, text, id, window),
            Block::Paragraph(text) => self.text(text).into_any_element(),
            Block::List(list) => self.list(list, depth, window, cx).into_any_element(),
            Block::Quote(blocks) if let Some(quote) = &self.quote => {
                let content = div().children(self.blocks(blocks, 0, window, cx));
                quote(content.into_any_element(), window, cx)
            }
            Block::Quote(blocks) => div()
                .id("quote")
                .role(Role::Blockquote)
                .border_l(length(metrics.space_1))
                .border_color(color(palette.marker))
                .pl(length(metrics.space_4))
                .text_color(color(palette.text_muted))
                .children(self.blocks(blocks, 0, window, cx))
                .into_any_element(),
            Block::Code(code) => {
                let text = CodeText {
                    code: &code,
                    tokens: &[],
                    line_numbers: false,
                    highlight_lines: &[],
                };
                code_area(self.area_id(), text, "Code".into(), Role::Group, window, cx)
                    .border_1()
                    .border_color(color(palette.border))
                    .rounded(length(metrics.radius_lg))
                    .bg(color(palette.surface))
                    .into_any_element()
            }
            Block::Table {
                label,
                columns,
                rows,
            } => match self.look {
                ProseLook::Prose => self.plain_table(label, columns, rows, window, cx),
                ProseLook::Markdown => self.table(label, columns, rows, window, cx),
            },
            Block::Terms(terms) => div()
                .id("terms")
                .role(Role::DescriptionList)
                .children(terms.into_iter().enumerate().map(|(index, (term, text))| {
                    div()
                        .id(("term", index))
                        .when(index > 0, |this| this.mt(self.em * 0.75))
                        .child(
                            div()
                                .id("name")
                                .role(Role::Term)
                                .text_color(color(palette.text_strong))
                                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                                .child(self.text(term)),
                        )
                        .child(
                            div()
                                .id("description")
                                .role(Role::Definition)
                                .pl(self.em * 1.625)
                                .child(self.text(text)),
                        )
                }))
                .into_any_element(),
            Block::Rule => div()
                .w_full()
                .h(px(1.))
                .bg(color(palette.border))
                .into_any_element(),
            Block::Element(element) => element,
            Block::Footnotes(label, list) => {
                let size = self.theme.font_size(metrics.font_sm, window);
                let small = Self {
                    em: size.to_pixels(window.rem_size()),
                    ..self.clone()
                };
                div()
                    .id("footnotes")
                    .role(Role::Group)
                    .aria_label(label)
                    .border_t_1()
                    .border_color(color(palette.border))
                    .pt(length(metrics.space_4))
                    .text_size(size)
                    .text_color(color(palette.text_muted))
                    .child(small.list(list, 0, window, cx))
                    .into_any_element()
            }
        }
    }

    fn text(&self, text: ProseText) -> impl IntoElement + use<> {
        paragraph("paragraph", div().w_full().min_w_0(), text.0)
    }

    fn heading(
        &self,
        level: usize,
        text: ProseText,
        id: Option<SharedString>,
        window: &Window,
    ) -> AnyElement {
        let (palette, metrics) = (self.theme.palette, self.theme.metrics);
        let markdown = self.look == ProseLook::Markdown;
        let marker = self.tracker.as_ref().zip(id);
        div()
            .id("heading")
            .role(Role::Heading)
            .aria_label(label(&text.0))
            .aria_level(level)
            .relative()
            .text_size(self.heading_size(level, window))
            .line_height(relative(if markdown {
                metrics.line_height_tight
            } else {
                metrics.line_height_snug
            }))
            .font_weight(if markdown {
                FontWeight(FONT_WEIGHT_MEDIUM)
            } else {
                FontWeight::BOLD
            })
            .text_color(color(if !markdown && level == 6 {
                palette.text_muted
            } else {
                palette.text_strong
            }))
            .children(marker.map(|(tracker, id)| tracker.marker(id)))
            .child(selectable("text", flow(div().min_w_0(), text.0, false)))
            .into_any_element()
    }

    fn list(
        &self,
        list: ProseList,
        depth: usize,
        window: &mut Window,
        cx: &mut App,
    ) -> impl IntoElement + use<> {
        let (palette, metrics) = (self.theme.palette, self.theme.metrics);
        let markdown = self.look == ProseLook::Markdown;
        let indent = if markdown {
            self.space(24. * metrics.density_scale, window)
        } else {
            self.em * 1.625
        };
        let space = match (markdown, list.loose) {
            (false, _) => self.em * 0.375,
            (true, false) => self.space(metrics.space_1, window),
            (true, true) => self.space(metrics.space_3, window),
        };
        let line = self.em * (metrics.line_height_normal + 0.15);
        let count = list.items.len();
        let mut items = Vec::with_capacity(count);
        for (index, item) in list.items.into_iter().enumerate() {
            let marker = match (&item.task, list.start) {
                (Some((done, label)), _) => {
                    self.task_box(*done, label.clone(), line).into_any_element()
                }
                (None, Some(start)) => div()
                    .w_full()
                    .pr(self.em * 0.25)
                    .text_align(TextAlign::Right)
                    .whitespace_nowrap()
                    .text_color(color(palette.text_muted))
                    .child(gpui::Text::new_inaccessible(
                        format!("{}.", start + index).into(),
                    ))
                    .into_any_element(),
                (None, None) => self.bullet(depth, line).into_any_element(),
            };
            let is_task = item.task.is_some();
            items.push(
                div()
                    .id(("item", index))
                    .role(Role::ListItem)
                    .aria_position_in_set(index + 1)
                    .aria_size_of_set(count)
                    .flex()
                    .items_start()
                    .when(index > 0, |this| this.mt(space))
                    .child(
                        div()
                            .flex_none()
                            .when(!is_task, |this| this.w(indent))
                            .when(is_task, |this| {
                                this.pr(if markdown {
                                    self.space(metrics.space_2, window)
                                } else {
                                    self.em * 0.625
                                })
                            })
                            .child(marker),
                    )
                    .child(div().flex_1().min_w_0().children(self.blocks(
                        item.blocks,
                        depth + 1,
                        window,
                        cx,
                    ))),
            );
        }
        div()
            .id("list")
            .role(Role::List)
            .w_full()
            .min_w_0()
            .children(items)
    }

    /// The mark of an item in a list without numbers. Each level has its own.
    fn bullet(&self, depth: usize, line: Pixels) -> Div {
        let size = self.em * 0.34;
        let muted = color(self.theme.palette.text_muted);
        let mark = div().size(size);
        div()
            .flex()
            .h(line)
            .items_center()
            .pl(self.em * 0.35)
            .child(match depth {
                0 => mark.rounded_full().bg(muted),
                1 => mark.rounded_full().border_1().border_color(muted),
                _ => mark.bg(muted),
            })
    }

    fn task_box(&self, done: bool, label: SharedString, line: Pixels) -> impl IntoElement + use<> {
        let (palette, metrics) = (self.theme.palette, self.theme.metrics);
        div()
            .id("task")
            .role(Role::Image)
            .aria_label(label)
            .flex()
            .h(line)
            .items_center()
            .child(
                div()
                    .size(length(metrics.icon_4_5))
                    .flex()
                    .items_center()
                    .justify_center()
                    .border_1()
                    .rounded(length(metrics.radius_xs))
                    .map(|this| {
                        if done {
                            this.border_color(color(palette.accent))
                                .bg(color(palette.accent))
                                .text_color(color(palette.accent_contrast))
                                .child(Icon::new(icons::CHECK).size(metrics.icon_3_5))
                        } else {
                            this.border_color(color(palette.border_strong))
                                .bg(color(palette.surface_raised))
                        }
                    }),
            )
    }

    /// The widths of the columns: the longest cell and the longest word.
    fn column_widths(
        &self,
        columns: &[(ProseText, ColumnAlign)],
        rows: &[Vec<ProseText>],
        size: Pixels,
        window: &Window,
        cx: &App,
    ) -> Vec<(Pixels, Pixels)> {
        columns
            .iter()
            .enumerate()
            .map(|(index, (header, _))| {
                let header = text_width(&header.0, size, FONT_WEIGHT_SEMIBOLD, window, cx);
                rows.iter()
                    .filter_map(|row| row.get(index))
                    .map(|cell| text_width(&cell.0, size, FONT_WEIGHT_MEDIUM, window, cx))
                    .fold(header, |(full, word), (cell, cell_word)| {
                        (full.max(cell), word.max(cell_word))
                    })
            })
            .collect()
    }

    fn table(
        &self,
        label: SharedString,
        columns: Vec<(ProseText, ColumnAlign)>,
        rows: Vec<Vec<ProseText>>,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let metrics = self.theme.metrics;
        let size = length(metrics.table_font_size).to_pixels(window.rem_size());
        let widths = self.column_widths(&columns, &rows, size, window, cx);
        let padding = self.space(2. * metrics.table_cell_padding_inline, window);
        let narrowest: Pixels = widths
            .iter()
            .map(|(_, word)| *word + padding)
            .fold(px(0.), |sum, width| sum + width);
        let mut table = Table::new("table", label)
            .striped(true)
            .min_width(narrowest);
        for ((header, align), (full, word)) in columns.into_iter().zip(widths) {
            let name = crate::components::text_flow::label(&header.0);
            let column = TableColumn::new(name)
                .header(TableCell::element(self.text(header)))
                .content(full, word);
            table = table.column(match align {
                ColumnAlign::Start => column,
                ColumnAlign::Center => column.center(),
                ColumnAlign::End => column.numeric(),
            });
        }
        let rows: Vec<TableRow> = rows
            .into_iter()
            .map(|cells| {
                cells.into_iter().fold(TableRow::new(), |row, cell| {
                    row.cell(TableCell::element(self.text(cell)))
                })
            })
            .collect();
        table.body(rows).into_any_element()
    }

    /// A table without a frame, as wide as its contents.
    fn plain_table(
        &self,
        label: SharedString,
        columns: Vec<(ProseText, ColumnAlign)>,
        rows: Vec<Vec<ProseText>>,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let (palette, metrics) = (self.theme.palette, self.theme.metrics);
        let size = self.theme.font_size(metrics.font_sm, window);
        let widths = self.column_widths(
            &columns,
            &rows,
            size.to_pixels(window.rem_size()),
            window,
            cx,
        );
        let padding = self.space(2. * metrics.space_3, window);
        let full: Pixels = widths
            .iter()
            .map(|(full, _)| *full + padding)
            .fold(px(0.), |sum, width| sum + width);
        let (row_count, column_count) = (rows.len() + 1, columns.len());
        let header: Vec<ProseText> = columns.into_iter().map(|(text, _)| text).collect();
        let rows = std::iter::once(header).chain(rows).enumerate();
        let rows = rows.map(|(row, cells)| {
            let cells = cells.into_iter().zip(&widths).enumerate();
            let cells = cells.map(|(column, (cell, (full, word)))| {
                div()
                    .id(("cell", column))
                    .role(if row == 0 {
                        Role::ColumnHeader
                    } else {
                        Role::Cell
                    })
                    .aria_column_index(column + 1)
                    .px(length(metrics.space_3))
                    .py(length(metrics.space_2))
                    .flex_basis(*full + padding)
                    .min_w(*word + padding)
                    .flex_shrink(1.)
                    .when(row == 0, |this| {
                        this.text_color(color(palette.text_strong))
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    })
                    .child(self.text(cell))
            });
            div()
                .id(("row", row))
                .role(Role::Row)
                .aria_row_index(row + 1)
                .flex()
                .border_b_1()
                .border_color(color(palette.border))
                .children(cells)
        });
        let table = div()
            .id("table")
            .role(Role::Table)
            .aria_label(label.clone())
            .aria_row_count(row_count)
            .aria_column_count(column_count)
            .w(full)
            .max_w_full()
            .text_size(size)
            .line_height(relative(metrics.line_height_normal))
            .children(rows);
        let id = self.area_id();
        let area = div().id(id.clone()).role(Role::Group).aria_label(label);
        side_scroll(&id, area, table, window, cx)
    }
}
