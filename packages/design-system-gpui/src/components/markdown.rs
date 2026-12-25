//! Markdown text. It needs the feature `markdown`.

use std::{
    cell::Cell,
    collections::{HashMap, HashSet},
    ops::RangeInclusive,
    rc::Rc,
};

use gpui::{
    AnyElement, App, ElementId, ImageSource, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, StyledImage as _, Window, div, img, prelude::FluentBuilder as _, relative,
};
use markdown::{
    Constructs, ParseOptions,
    mdast::{AlignKind, Heading, List, ListItem, Node, Table},
    to_mdast,
};

use crate::{
    CodeBlock, CodeToken, ContentsTracker, Link, LinkUnderline, ProseSize,
    components::{
        code::Code,
        prose::{Block, ColumnAlign, ProseItem, ProseList, ProseLook, ProseText, Writer},
        text_flow::{PartStyle, TextPart, paragraph},
    },
    theme::{Theme, length},
};

/// Deeper content is shown as text, so that a text cannot fill the stack.
const MAX_DEPTH: usize = 100;
/// The cells that a text can add to short rows. A small text must not make a huge table.
const MAX_ADDED_CELLS: usize = 10_000;
/// No code has more lines, and wrong numbers must not fill the memory.
const MAX_LINE: usize = 10_000;

/// The syntax of a [`Markdown`]. All of it is on by default.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct MarkdownFeatures {
    pub tables: bool,
    pub task_lists: bool,
    pub strikethrough: bool,
    /// Links from plain addresses. `<https://…>` always works.
    pub autolinks: bool,
    pub footnotes: bool,
    /// Without it, the description takes the place of the image.
    pub images: bool,
}

impl Default for MarkdownFeatures {
    fn default() -> Self {
        Self {
            tables: true,
            task_lists: true,
            strikethrough: true,
            autolinks: true,
            footnotes: true,
            images: true,
        }
    }
}

/// What a [`Markdown`] does with HTML.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum MarkdownHtml {
    /// Shows it as text.
    #[default]
    Escape,
    /// Removes the tags, and the blocks with their text.
    Omit,
}

/// The texts of a [`Markdown`].
#[derive(Clone, Debug)]
pub struct MarkdownLabels {
    pub copy: SharedString,
    pub copied: SharedString,
    /// The name of a table for screen readers.
    pub table: SharedString,
    pub task_done: SharedString,
    pub task_open: SharedString,
    pub footnotes: SharedString,
    /// The name of a link to a footnote. The number follows it.
    pub footnote: SharedString,
    /// The name of the link back to the text. The number follows it.
    pub footnote_back: SharedString,
}

impl Default for MarkdownLabels {
    fn default() -> Self {
        Self {
            copy: "Copy".into(),
            copied: "Copied".into(),
            table: "Table".into(),
            task_done: "Completed".into(),
            task_open: "Not completed".into(),
            footnotes: "Footnotes".into(),
            footnote: "Footnote".into(),
            footnote_back: "Back to reference".into(),
        }
    }
}

type ElementMap = Rc<dyn Fn(AnyElement, &mut Window, &mut App) -> AnyElement>;
type CodeMap = Rc<dyn Fn(&str, Option<&str>) -> Option<AnyElement>>;
type UrlMap = Rc<dyn Fn(&str) -> Option<String>>;
type ImageMap = Rc<dyn Fn(&str) -> Option<ImageSource>>;
type Highlighter = Rc<dyn Fn(&str, Option<&str>) -> Vec<CodeToken>>;
type LinkHandler = Rc<dyn Fn(&str, &mut Window, &mut App)>;

/// Other elements for the parts of a [`Markdown`].
#[derive(Clone, Default)]
pub struct MarkdownComponents {
    blockquote: Option<ElementMap>,
    link: Option<Rc<dyn Fn(Link) -> Link>>,
    code: Option<CodeMap>,
}

impl MarkdownComponents {
    pub fn new() -> Self {
        Self::default()
    }

    /// Receives the content of a quotation.
    pub fn blockquote<E: IntoElement>(
        mut self,
        render: impl Fn(AnyElement, &mut Window, &mut App) -> E + 'static,
    ) -> Self {
        self.blockquote = Some(Rc::new(move |content, window, cx| {
            render(content, window, cx).into_any_element()
        }));
        self
    }

    /// Changes the look of the links.
    pub fn link(mut self, change: impl Fn(Link) -> Link + 'static) -> Self {
        self.link = Some(Rc::new(change));
        self
    }

    /// Receives a block of code and its language. Without a result, the default block shows.
    pub fn code(
        mut self,
        render: impl Fn(&str, Option<&str>) -> Option<AnyElement> + 'static,
    ) -> Self {
        self.code = Some(Rc::new(render));
        self
    }
}

/// A heading of a Markdown text.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct MarkdownHeading {
    pub id: SharedString,
    pub level: usize,
    pub text: SharedString,
}

/// The headings of a text, for example for a [`crate::TableOfContents`].
pub fn markdown_headings(source: &str) -> Vec<MarkdownHeading> {
    let mode = Mode::default();
    Document::parse(source, mode).headings
}

/// Shows a Markdown text with the GitHub extensions. The text can come from other people: links and images open only
/// with the allowed protocols, and HTML never runs.
#[derive(IntoElement)]
pub struct Markdown {
    id: ElementId,
    source: SharedString,
    size: ProseSize,
    mode: Mode,
    tracker: Option<ContentsTracker>,
    look: Look,
}

/// How the parser reads the text.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
struct Mode {
    features: MarkdownFeatures,
    html: MarkdownHtml,
    inline: bool,
}

/// How the text looks.
struct Look {
    breaks: bool,
    heading_offset: usize,
    link_protocols: Vec<SharedString>,
    transform_link_url: Option<UrlMap>,
    on_link_click: Option<LinkHandler>,
    image_protocols: Vec<SharedString>,
    image_source: Option<ImageMap>,
    copyable: bool,
    show_language: bool,
    highlight: Option<Highlighter>,
    labels: MarkdownLabels,
    components: MarkdownComponents,
}

impl Markdown {
    pub fn new(id: impl Into<ElementId>, source: impl Into<SharedString>) -> Self {
        let protocols = |names: &[&'static str]| names.iter().map(|name| (*name).into()).collect();
        Self {
            id: id.into(),
            source: source.into(),
            size: ProseSize::default(),
            mode: Mode::default(),
            tracker: None,
            look: Look {
                breaks: false,
                heading_offset: 0,
                link_protocols: protocols(&["http", "https", "mailto", "tel"]),
                transform_link_url: None,
                on_link_click: None,
                image_protocols: protocols(&["http", "https"]),
                image_source: None,
                copyable: true,
                show_language: true,
                highlight: None,
                labels: MarkdownLabels::default(),
                components: MarkdownComponents::default(),
            },
        }
    }

    pub fn size(mut self, size: ProseSize) -> Self {
        self.size = size;
        self
    }

    pub fn features(mut self, features: MarkdownFeatures) -> Self {
        self.mode.features = features;
        self
    }

    pub fn html(mut self, html: MarkdownHtml) -> Self {
        self.mode.html = html;
        self
    }

    /// Reads only the syntax inside a paragraph, for example for a title. The text keeps the font around it.
    pub fn inline(mut self, inline: bool) -> Self {
        self.mode.inline = inline;
        self
    }

    /// Shows single line breaks of the source.
    pub fn breaks(mut self, breaks: bool) -> Self {
        self.look.breaks = breaks;
        self
    }

    /// Adds this number to the level of each heading. The last level is 6.
    pub fn heading_offset(mut self, offset: usize) -> Self {
        self.look.heading_offset = offset;
        self
    }

    /// The protocols of links. Relative addresses and anchors are always allowed.
    pub fn link_protocols<T: Into<SharedString>>(
        mut self,
        protocols: impl IntoIterator<Item = T>,
    ) -> Self {
        self.look.link_protocols = protocols.into_iter().map(Into::into).collect();
        self
    }

    /// Changes an address before the check of the protocol. Without a result, the link becomes text.
    pub fn transform_link_url(
        mut self,
        transform: impl Fn(&str) -> Option<String> + 'static,
    ) -> Self {
        self.look.transform_link_url = Some(Rc::new(transform));
        self
    }

    /// Opens the links. By default, the browser opens the addresses that have a protocol.
    pub fn on_link_click(
        mut self,
        handler: impl Fn(&str, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.look.on_link_click = Some(Rc::new(handler));
        self
    }

    /// The protocols of images.
    pub fn image_protocols<T: Into<SharedString>>(
        mut self,
        protocols: impl IntoIterator<Item = T>,
    ) -> Self {
        self.look.image_protocols = protocols.into_iter().map(Into::into).collect();
        self
    }

    /// Finds the image for an address. Without it, gpui loads the address with the HTTP client of the application.
    pub fn image_source(mut self, source: impl Fn(&str) -> Option<ImageSource> + 'static) -> Self {
        self.look.image_source = Some(Rc::new(source));
        self
    }

    pub fn copyable(mut self, copyable: bool) -> Self {
        self.look.copyable = copyable;
        self
    }

    pub fn show_language(mut self, show: bool) -> Self {
        self.look.show_language = show;
        self
    }

    /// Finds the parts of the code that have a color. It receives the code and the language.
    pub fn highlight(
        mut self,
        highlight: impl Fn(&str, Option<&str>) -> Vec<CodeToken> + 'static,
    ) -> Self {
        self.look.highlight = Some(Rc::new(highlight));
        self
    }

    pub fn labels(mut self, labels: MarkdownLabels) -> Self {
        self.look.labels = labels;
        self
    }

    pub fn components(mut self, components: MarkdownComponents) -> Self {
        self.look.components = components;
        self
    }

    /// Opens the links to headings and footnotes, and tells a [`crate::TableOfContents`] the places of the headings.
    pub fn tracker(mut self, tracker: &ContentsTracker) -> Self {
        self.tracker = Some(tracker.clone());
        self
    }
}

/// A text that the parser read.
struct Document {
    children: Vec<Node>,
    /// In the order of the text. The headings of footnotes have no identifiers.
    headings: Vec<MarkdownHeading>,
    /// The address of each definition.
    definitions: HashMap<String, String>,
    footnotes: HashMap<String, Vec<Node>>,
}

impl Document {
    fn parse(source: &str, mode: Mode) -> Self {
        let Mode {
            features,
            html,
            inline,
        } = mode;
        let block = !inline;
        let options = ParseOptions {
            constructs: Constructs {
                gfm_autolink_literal: features.autolinks,
                gfm_footnote_definition: features.footnotes && block,
                gfm_label_start_footnote: features.footnotes && block,
                gfm_strikethrough: features.strikethrough,
                gfm_table: features.tables && block,
                gfm_task_list_item: features.task_lists,
                html_flow: html == MarkdownHtml::Omit && block,
                html_text: html == MarkdownHtml::Omit,
                block_quote: block,
                code_fenced: block,
                code_indented: block,
                heading_atx: block,
                heading_setext: block,
                list_item: block,
                thematic_break: block,
                ..Constructs::default()
            },
            ..ParseOptions::default()
        };
        let children = match to_mdast(source, &options) {
            Ok(Node::Root(root)) => root.children,
            _ => Vec::new(),
        };
        let mut document = Self {
            children: Vec::new(),
            headings: Vec::new(),
            definitions: HashMap::new(),
            footnotes: HashMap::new(),
        };
        let mut slugs = Slugs::default();
        let mut stack: Vec<(&Node, bool)> =
            children.iter().rev().map(|node| (node, false)).collect();
        while let Some((node, mut footnote)) = stack.pop() {
            match node {
                Node::Heading(heading) if !footnote => {
                    let text = heading_text(heading);
                    document.headings.push(MarkdownHeading {
                        id: slugs.next(&text),
                        level: usize::from(heading.depth),
                        text: text.into(),
                    });
                    continue;
                }
                // The first definition counts.
                Node::Definition(definition) => {
                    document
                        .definitions
                        .entry(definition.identifier.clone())
                        .or_insert_with(|| definition.url.clone());
                }
                Node::FootnoteDefinition(definition) => {
                    document
                        .footnotes
                        .entry(definition.identifier.clone())
                        .or_insert_with(|| definition.children.clone());
                    footnote = true;
                }
                _ => {}
            }
            let children = node.children().into_iter().flatten().rev();
            stack.extend(children.map(|child| (child, footnote)));
        }
        document.children = children;
        document
    }
}

fn heading_text(heading: &Heading) -> String {
    let text = plain_text(&heading.children);
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Makes an identifier from the text of a heading, like GitHub.
#[derive(Default)]
struct Slugs {
    used: HashSet<String>,
    counts: HashMap<String, usize>,
}

impl Slugs {
    fn next(&mut self, text: &str) -> SharedString {
        let base: String = text
            .to_lowercase()
            .chars()
            .filter(|char| char.is_alphanumeric() || "_- ".contains(*char))
            .map(|char| if char == ' ' { '-' } else { char })
            .collect();
        let base = if base.is_empty() {
            "section".into()
        } else {
            base
        };
        let count = self.counts.entry(base.clone()).or_insert(1);
        let mut slug = base.clone();
        while !self.used.insert(slug.clone()) {
            slug = format!("{base}-{count}");
            *count += 1;
        }
        slug.into()
    }
}

/// The visible text.
fn plain_text(nodes: &[Node]) -> String {
    let mut text = String::new();
    let mut stack: Vec<&Node> = nodes.iter().rev().collect();
    while let Some(node) = stack.pop() {
        match node {
            Node::Text(node) => text += &node.value,
            Node::InlineCode(node) => text += &node.value,
            Node::Code(node) => text += &node.value,
            Node::Image(node) => text += &node.alt,
            Node::ImageReference(node) => text += &node.alt,
            Node::Break(_) => text.push(' '),
            _ => stack.extend(node.children().into_iter().flatten().rev()),
        }
    }
    text
}

/// The protocol of an address. Everything before a colon in the first part of the path counts as a protocol.
fn protocol(url: &str) -> Option<String> {
    // Some programs ignore these characters, so `java\nscript:` is an address too.
    let clean: String = url
        .chars()
        .filter(|char| {
            !(char.is_control()
                || char.is_whitespace()
                || matches!(*char, '\u{ad}' | '\u{200b}'..='\u{200f}' | '\u{2060}'..='\u{206f}' | '\u{feff}'))
        })
        .collect();
    if clean.starts_with(['/', '\\']) && clean[1..].starts_with(['/', '\\']) {
        return Some("https".into());
    }
    let end = clean.find(|char| "/?#\\:".contains(char))?;
    clean[end..]
        .starts_with(':')
        .then(|| clean[..end].to_lowercase())
}

/// The title and the marked lines after the language, such as `title="app.ts" {1,4-6}`.
fn code_meta(meta: &str) -> (Option<String>, Vec<usize>) {
    let title = ['"', '\''].into_iter().find_map(|quote| {
        let start = format!("title={quote}");
        let at = meta
            .match_indices(&start)
            .find(|(index, _)| *index == 0 || meta[..*index].ends_with(char::is_whitespace))?;
        let rest = &meta[at.0 + start.len()..];
        rest.split_once(quote).map(|(title, _)| title.to_string())
    });
    let ranges = meta
        .split_once('{')
        .and_then(|(_, rest)| rest.split_once('}'))
        .map_or("", |(ranges, _)| ranges);
    let range = |range: &str| -> Option<RangeInclusive<usize>> {
        let (first, last) = range.split_once('-').unwrap_or((range, range));
        let (first, last): (usize, usize) = (first.trim().parse().ok()?, last.trim().parse().ok()?);
        (first > 0).then(|| first..=last.min(MAX_LINE))
    };
    let mut lines: Vec<usize> = Vec::new();
    for range in ranges.split(',').filter_map(range) {
        if lines.len() < MAX_LINE {
            lines.extend(range);
        }
    }
    lines.sort_unstable();
    lines.dedup();
    (title.filter(|title| !title.is_empty()), lines)
}

/// Turns the parsed text into the parts of a long text.
struct Builder<'a> {
    document: &'a Document,
    look: &'a Look,
    tracker: Option<&'a ContentsTracker>,
    theme: Theme,
    headings: Cell<usize>,
    links: Cell<usize>,
    added_cells: Cell<usize>,
    /// The footnotes with a reference, in the order of the first reference.
    footnotes: Vec<String>,
}

impl Builder<'_> {
    fn next_id(&self, name: &'static str) -> ElementId {
        let index = self.links.get();
        self.links.set(index + 1);
        (name, index).into()
    }

    fn blocks(&mut self, nodes: &[Node], depth: usize) -> Vec<Block> {
        if depth > MAX_DEPTH {
            return vec![Block::Paragraph(plain_text(nodes).into())];
        }
        nodes
            .iter()
            .filter_map(|node| self.block(node, depth))
            .collect()
    }

    fn block(&mut self, node: &Node, depth: usize) -> Option<Block> {
        Some(match node {
            Node::Heading(heading) => {
                let index = self.headings.get();
                let known = self.document.headings.get(index);
                self.headings.set(index + 1);
                let level = usize::from(heading.depth) + self.look.heading_offset;
                Block::Heading {
                    level: level.clamp(1, 6),
                    id: known.map(|heading| heading.id.clone()),
                    text: self.text(&heading.children),
                }
            }
            Node::Paragraph(paragraph) => {
                let text = self.text(&paragraph.children);
                if text.0.is_empty() {
                    return None;
                }
                Block::Paragraph(text)
            }
            Node::Blockquote(quote) => Block::Quote(self.blocks(&quote.children, depth + 1)),
            Node::List(list) => Block::List(self.list(list, depth)),
            Node::Code(code) => {
                let language = code.lang.as_deref();
                let custom = self.look.components.code.as_ref();
                if let Some(element) = custom.and_then(|render| render(&code.value, language)) {
                    return Some(Block::Element(element));
                }
                let (title, lines) = code_meta(code.meta.as_deref().unwrap_or_default());
                let labels = &self.look.labels;
                let tokens = self.look.highlight.as_ref();
                let tokens = tokens.map(|highlight| highlight(&code.value, language));
                let block = CodeBlock::new(self.next_id("code"), code.value.clone())
                    .copyable(self.look.copyable)
                    .show_language(self.look.show_language)
                    .copy_label(labels.copy.clone())
                    .copied_label(labels.copied.clone())
                    .highlight_lines(lines)
                    .tokens(tokens.unwrap_or_default());
                let block = match language {
                    Some(language) => block.language(language.to_string()),
                    None => block,
                };
                let block = match title {
                    Some(title) => block.title(title),
                    None => block,
                };
                Block::Element(block.into_any_element())
            }
            Node::Table(table) => self.table(table),
            Node::ThematicBreak(_) => Block::Rule,
            Node::Html(_) | Node::Definition(_) | Node::FootnoteDefinition(_) => return None,
            node => {
                let text = self.text(std::slice::from_ref(node));
                if text.0.is_empty() {
                    return None;
                }
                Block::Paragraph(text)
            }
        })
    }

    fn list(&mut self, list: &List, depth: usize) -> ProseList {
        let is_loose = |node: &Node| matches!(node, Node::ListItem(item) if item.spread);
        ProseList {
            start: list
                .ordered
                .then(|| list.start.map_or(1, |start| start as usize)),
            loose: list.spread || list.children.iter().any(is_loose),
            items: list
                .children
                .iter()
                .filter_map(|node| match node {
                    Node::ListItem(item) => Some(self.item(item, depth)),
                    _ => None,
                })
                .collect(),
        }
    }

    fn item(&mut self, item: &ListItem, depth: usize) -> ProseItem {
        let labels = &self.look.labels;
        let task = item.checked.map(|done| {
            let label = if done {
                &labels.task_done
            } else {
                &labels.task_open
            };
            (done, label.clone())
        });
        ProseItem {
            blocks: self.blocks(&item.children, depth + 1),
            task,
        }
    }

    fn table(&mut self, table: &Table) -> Block {
        let mut rows = table.children.iter().filter_map(|node| match node {
            Node::TableRow(row) => Some(&row.children),
            _ => None,
        });
        let cell = |builder: &mut Self, cells: &[Node], index: usize| match cells.get(index) {
            Some(Node::TableCell(cell)) => builder.text(&cell.children),
            _ => {
                let added = &builder.added_cells;
                added.set(added.get() + 1);
                ProseText::default()
            }
        };
        let header = rows.next().map(Vec::as_slice).unwrap_or_default();
        let width = header.len();
        let columns = (0..width)
            .map(|index| {
                let align = match table.align.get(index) {
                    Some(AlignKind::Center) => ColumnAlign::Center,
                    Some(AlignKind::Right) => ColumnAlign::End,
                    _ => ColumnAlign::Start,
                };
                (cell(self, header, index), align)
            })
            .collect();
        // The header sets the number of the cells.
        let rows = rows
            .map(|cells| {
                let limited = self.added_cells.get() > MAX_ADDED_CELLS;
                let width = if limited {
                    cells.len().min(width)
                } else {
                    width
                };
                (0..width).map(|index| cell(self, cells, index)).collect()
            })
            .collect();
        Block::Table {
            label: self.look.labels.table.clone(),
            columns,
            rows,
        }
    }

    fn text(&mut self, nodes: &[Node]) -> ProseText {
        let mut parts = Vec::new();
        self.inline(nodes, PartStyle::default(), 0, &mut parts);
        // A removed tag can leave a space at the start.
        if let Some(first) = parts.first_mut()
            && first.element.is_none()
        {
            first.label = first.label.trim_start().to_string().into();
        }
        ProseText(parts)
    }

    fn plain(&self, text: &str, style: PartStyle, parts: &mut Vec<TextPart>) {
        for (index, line) in text.split('\n').enumerate() {
            if index > 0 {
                parts.push(if self.look.breaks {
                    TextPart::line_break()
                } else {
                    " ".into()
                });
            }
            if !line.is_empty() {
                parts.push(TextPart {
                    style,
                    ..TextPart::new(line.to_string())
                });
            }
        }
    }

    fn inline(
        &mut self,
        nodes: &[Node],
        style: PartStyle,
        depth: usize,
        parts: &mut Vec<TextPart>,
    ) {
        if depth > MAX_DEPTH {
            self.plain(&plain_text(nodes), style, parts);
            return;
        }
        for node in nodes {
            match node {
                Node::Text(text) => self.plain(&text.value, style, parts),
                Node::Strong(node) => {
                    let style = PartStyle {
                        strong: true,
                        ..style
                    };
                    self.inline(&node.children, style, depth + 1, parts);
                }
                Node::Emphasis(node) => {
                    let style = PartStyle {
                        emphasis: true,
                        ..style
                    };
                    self.inline(&node.children, style, depth + 1, parts);
                }
                Node::Delete(node) => {
                    let style = PartStyle {
                        strikethrough: true,
                        ..style
                    };
                    self.inline(&node.children, style, depth + 1, parts);
                }
                Node::InlineCode(code) => parts.push(TextPart {
                    style,
                    ..Code::new(code.value.replace('\n', " ")).into()
                }),
                Node::Break(_) => parts.push(TextPart::line_break()),
                Node::Link(link) => self.link(&link.children, &link.url, style, depth, parts),
                Node::LinkReference(link) => {
                    match self.document.definitions.get(&link.identifier) {
                        Some(url) => self.link(&link.children, url, style, depth, parts),
                        None => self.inline(&link.children, style, depth + 1, parts),
                    }
                }
                Node::Image(image) => match self.image(&image.url, &image.alt) {
                    Some(element) => parts.push(TextPart::element(image.alt.clone(), element)),
                    None => self.plain(&image.alt, style, parts),
                },
                Node::ImageReference(image) => {
                    let url = self.document.definitions.get(&image.identifier);
                    match url.and_then(|url| self.image(url, &image.alt)) {
                        Some(element) => parts.push(TextPart::element(image.alt.clone(), element)),
                        None => self.plain(&image.alt, style, parts),
                    }
                }
                Node::FootnoteReference(reference) => {
                    if self.document.footnotes.contains_key(&reference.identifier) {
                        parts.push(self.footnote_reference(&reference.identifier));
                    }
                }
                Node::Html(_) => {}
                node => {
                    if let Some(children) = node.children() {
                        self.inline(children, style, depth + 1, parts);
                    }
                }
            }
        }
    }

    /// The address when the link is allowed.
    fn link_url(&self, url: &str) -> Option<String> {
        let url = match &self.look.transform_link_url {
            Some(transform) => transform(url)?,
            None => url.to_string(),
        };
        let allowed = match protocol(&url) {
            Some(name) => self
                .look
                .link_protocols
                .iter()
                .any(|known| **known == *name),
            None => true,
        };
        allowed.then_some(url)
    }

    fn open(&self, url: String) -> impl Fn(&mut Window, &mut App) + 'static {
        let tracker = self.tracker.cloned();
        let handler = self.look.on_link_click.clone();
        move |window, cx| {
            if let (Some(id), Some(tracker)) = (url.strip_prefix('#'), &tracker) {
                tracker.scroll_to(&id.to_string().into());
                window.refresh();
            } else if let Some(handler) = &handler {
                handler(&url, window, cx);
            } else if protocol(&url).is_some() {
                cx.open_url(&url);
            }
        }
    }

    fn link(
        &mut self,
        children: &[Node],
        url: &str,
        mut style: PartStyle,
        depth: usize,
        parts: &mut Vec<TextPart>,
    ) {
        let Some(url) = self.link_url(url) else {
            self.inline(children, style, depth + 1, parts);
            return;
        };
        // The style of the whole label.
        let mut content = children;
        while let [node] = content {
            content = match node {
                Node::Strong(node) => {
                    style.strong = true;
                    &node.children
                }
                Node::Emphasis(node) => {
                    style.emphasis = true;
                    &node.children
                }
                Node::Delete(node) => {
                    style.strikethrough = true;
                    &node.children
                }
                _ => break,
            };
        }
        let label = plain_text(children).replace('\n', " ");
        let external = protocol(&url).is_some_and(|name| name.starts_with("http"));
        let id = self.next_id("link");
        let open = self.open(url);
        let picture = match content {
            [Node::Image(image)] => self.image(&image.url, &image.alt),
            [Node::ImageReference(image)] => {
                let url = self.document.definitions.get(&image.identifier);
                url.and_then(|url| self.image(url, &image.alt))
            }
            _ => None,
        };
        if let Some(picture) = picture {
            let link = gpui_kit::base::Button::new(id)
                .role(Role::Link)
                .accessibility_label(label.clone())
                .on_click(move |_, window, cx| open(window, cx))
                .child(picture);
            parts.push(TextPart::element(label, link));
            return;
        }
        let link = Link::new(id, label.clone())
            .external(external)
            .underline(LinkUnderline::Always)
            .on_click(move |_, window, cx| open(window, cx));
        let link = match &self.look.components.link {
            Some(change) => change(link),
            None => link,
        };
        parts.push(TextPart {
            style,
            ..TextPart::element(label, link)
        });
    }

    fn image(&self, url: &str, alt: &str) -> Option<AnyElement> {
        let source = match &self.look.image_source {
            Some(source) => source(url)?,
            None => {
                let name = protocol(url)?;
                let allowed = self
                    .look
                    .image_protocols
                    .iter()
                    .any(|known| **known == *name);
                allowed.then(|| ImageSource::from(url.to_string()))?
            }
        };
        let alt = SharedString::from(alt.to_string());
        Some(
            div()
                .id(self.next_id("image"))
                .when(!alt.is_empty(), |this| {
                    this.role(Role::Image).aria_label(alt.clone())
                })
                .max_w_full()
                .child(
                    img(source)
                        .max_w_full()
                        .rounded(length(self.theme.metrics.radius_md))
                        .with_fallback(move || {
                            gpui::Text::new_inaccessible(alt.clone()).into_any_element()
                        }),
                )
                .into_any_element(),
        )
    }

    fn footnote_reference(&mut self, identifier: &str) -> TextPart {
        let known = self.footnotes.iter().position(|known| known == identifier);
        let index = known.unwrap_or_else(|| {
            self.footnotes.push(identifier.to_string());
            self.footnotes.len() - 1
        });
        let number = index + 1;
        let name = format!("{} {number}", self.look.labels.footnote);
        let small = div()
            .id(self.next_id("footnote"))
            .relative()
            .bottom(relative(0.25))
            .text_size(gpui::rems(0.75));
        let small = match self.tracker {
            Some(tracker) => {
                let link = Link::new("link", number.to_string())
                    .accessibility_label(name.clone())
                    .underline(LinkUnderline::None)
                    .on_click({
                        let open = self.open(format!("#fn-{number}"));
                        move |_, window, cx| open(window, cx)
                    });
                // The way back goes to the first reference.
                let marker = known
                    .is_none()
                    .then(|| tracker.marker(format!("fnref-{number}").into()));
                small.children(marker).child(link)
            }
            None => small
                .role(Role::Label)
                .aria_label(name.clone())
                .child(number.to_string()),
        };
        TextPart::element(name, small)
    }

    /// The footnotes with a reference. A footnote can refer to more footnotes.
    fn footnotes(&mut self) -> Option<Block> {
        let mut items = Vec::new();
        while let Some(identifier) = self.footnotes.get(items.len()) {
            let document = self.document;
            let children = &document.footnotes[identifier];
            let number = items.len() + 1;
            // The headings in a footnote have no identifiers.
            self.headings.set(usize::MAX / 2);
            let mut blocks = self.blocks(children, 1);
            if let Some(tracker) = self.tracker {
                let label = format!("{} {number}", self.look.labels.footnote_back);
                let open = self.open(format!("#fnref-{number}"));
                let link = Link::new(self.next_id("footnote"), "↩\u{fe0e}")
                    .accessibility_label(label)
                    .underline(LinkUnderline::None)
                    .on_click(move |_, window, cx| open(window, cx));
                let link = tracker.section(format!("fn-{number}"), link);
                let link = TextPart::element("↩", link);
                match blocks.last_mut() {
                    Some(Block::Paragraph(text)) => {
                        text.0.push(TextPart::new(" "));
                        text.0.push(link);
                    }
                    _ => blocks.push(Block::Paragraph(link.into())),
                }
            }
            items.push(ProseItem { blocks, task: None });
        }
        (!items.is_empty()).then(|| {
            let list = ProseList {
                start: Some(1),
                items,
                loose: false,
            };
            Block::Footnotes(self.look.labels.footnotes.clone(), list)
        })
    }
}

struct Parsed {
    source: SharedString,
    mode: Mode,
    document: Rc<Document>,
}

impl RenderOnce for Markdown {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let (source, mode) = (self.source, self.mode);
        let parsed = window.use_keyed_state((self.id.clone(), "document"), cx, |_, _| None);
        let document = parsed.update(cx, |parsed: &mut Option<Parsed>, _| {
            if let Some(parsed) = parsed
                && parsed.source == source
                && parsed.mode == mode
            {
                return parsed.document.clone();
            }
            let document = Rc::new(Document::parse(&source, mode));
            *parsed = Some(Parsed {
                source,
                mode,
                document: document.clone(),
            });
            document
        });
        let mut look = self.look;
        if !mode.features.images {
            look.image_protocols.clear();
            look.image_source = None;
        }
        let mut builder = Builder {
            document: &document,
            look: &look,
            tracker: self.tracker.as_ref(),
            theme: Theme::current(window, cx),
            headings: Cell::default(),
            links: Cell::default(),
            added_cells: Cell::default(),
            footnotes: Vec::new(),
        };
        if mode.inline {
            let mut parts: Vec<TextPart> = Vec::new();
            for node in &document.children {
                if !parts.is_empty() {
                    parts.push(" ".into());
                }
                let nodes = std::slice::from_ref(node);
                builder.inline(nodes, PartStyle::default(), 0, &mut parts);
            }
            return paragraph(self.id, div().min_w_0(), parts).into_any_element();
        }
        let mut blocks = builder.blocks(&document.children, 0);
        blocks.extend(builder.footnotes());
        let writer = Writer::new(
            self.id,
            ProseLook::Markdown,
            false,
            self.tracker.clone(),
            window,
            cx,
        )
        .quote(look.components.blockquote.clone());
        writer
            .document(self.size, blocks, window, cx)
            .into_any_element()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_headings() {
        let headings = markdown_headings(
            "# One\n\n## Two `code`\n\n> ## Two code\n\ntext[^a]\n\n[^a]: # Not here\n\n### ***\n",
        );
        let ids: Vec<&str> = headings.iter().map(|heading| heading.id.as_ref()).collect();
        assert_eq!(ids, ["one", "two-code", "two-code-1", "section"]);
        assert_eq!(headings[1].text, "Two code");
        assert_eq!(headings[1].level, 2);
    }

    #[test]
    fn finds_the_protocol_of_an_address() {
        for (url, name) in [
            ("https://example.com", Some("https")),
            ("java\nscript:alert(1)", Some("javascript")),
            (" JAVASCRIPT:x", Some("javascript")),
            ("//example.com", Some("https")),
            ("/a:b", None),
            ("#a:b", None),
            ("page.html", None),
        ] {
            assert_eq!(protocol(url).as_deref(), name, "{url}");
        }
    }

    #[test]
    fn reads_the_text_after_the_language() {
        assert_eq!(
            code_meta("title=\"theme.js\" {2,4-6,5}"),
            (Some("theme.js".into()), vec![2, 4, 5, 6])
        );
        assert_eq!(code_meta("{0,x,3-1}"), (None, vec![]));
        assert_eq!(code_meta("{9999-99999999999}").1, [9999, 10_000]);
    }

    #[test]
    fn reads_deep_text() {
        let source = ">".repeat(5_000) + " text";
        assert_eq!(Document::parse(&source, Mode::default()).children.len(), 1);
        let source = "*a ".repeat(5_000);
        assert_eq!(Document::parse(&source, Mode::default()).children.len(), 1);
    }
}
