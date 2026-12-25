//! The texts of the documentation. `tools/native-docs` makes them and describes the format.

use std::sync::LazyLock;

use cofob_design_system::{CodeBlock, CodeToken, CodeTokenKind};
use gpui::{ElementId, SharedString};
use serde::Deserialize;

/// The texts, or nothing without `docs.json`.
pub fn docs() -> Option<&'static Docs> {
    static DOCS: LazyLock<Option<Docs>> = LazyLock::new(|| {
        serde_json::from_str(include_str!(concat!(env!("OUT_DIR"), "/docs.json")))
            .expect("docs.json has the format of this gallery")
    });
    DOCS.as_ref()
}

#[derive(Deserialize)]
pub struct Docs {
    pub description: Vec<Span>,
    pub site: String,
    pub installation: Vec<Block>,
    pub rules: Vec<Block>,
    pub accessibility: Vec<Block>,
    pub foundations: Foundations,
    pub examples: Vec<ExampleApp>,
    pub groups: Vec<Group>,
}

#[derive(Deserialize)]
pub struct Span {
    pub text: SharedString,
    #[serde(default)]
    pub code: bool,
    /// The name of the component that it is a link to.
    pub component: Option<String>,
    pub url: Option<SharedString>,
}

#[derive(Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Block {
    Heading { content: Vec<Span> },
    Paragraph { content: Vec<Span> },
    List { items: Vec<Item> },
    Code { code: Code },
}

#[derive(Deserialize)]
pub struct Item {
    pub content: Vec<Span>,
    #[serde(default)]
    pub items: Vec<Item>,
}

#[derive(Deserialize)]
pub struct Code {
    pub language: SharedString,
    pub text: SharedString,
    /// The start, the end, and the color of each part.
    pub colors: Vec<usize>,
}

#[derive(Deserialize)]
pub struct Foundations {
    pub colors: Vec<TokenGroup>,
    pub sizes: Vec<TokenGroup>,
}

#[derive(Deserialize)]
pub struct TokenGroup {
    pub title: SharedString,
    pub tokens: Vec<Token>,
}

#[derive(Deserialize)]
pub struct Token {
    pub name: SharedString,
    #[serde(default)]
    pub r#use: SharedString,
}

#[derive(Deserialize)]
pub struct ExampleApp {
    pub id: SharedString,
    pub title: SharedString,
    pub description: SharedString,
    pub url: SharedString,
}

#[derive(Deserialize)]
pub struct Group {
    pub title: SharedString,
    pub components: Vec<Component>,
}

#[derive(Deserialize)]
pub struct Component {
    pub name: SharedString,
    pub slug: String,
    pub description: Vec<Span>,
    #[serde(default)]
    pub r#use: Vec<Span>,
    #[serde(default)]
    pub instead: Vec<Alternative>,
    pub states: [State; 1],
    pub source: Option<SharedString>,
    pub examples: Vec<Example>,
    pub api: Option<Code>,
}

#[derive(Deserialize)]
pub struct Alternative {
    pub component: String,
    pub content: Vec<Span>,
}

#[derive(Deserialize)]
pub struct State {
    pub state: Progress,
    #[serde(default)]
    pub names: Vec<SharedString>,
    #[serde(default)]
    pub note: Vec<Span>,
    #[serde(default)]
    pub reason: Vec<Span>,
}

#[derive(Clone, Copy, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Progress {
    Done,
    Planned,
    None,
}

#[derive(Deserialize)]
pub struct Example {
    pub title: String,
    pub code: Vec<Code>,
}

impl Docs {
    pub fn components(&self) -> impl Iterator<Item = &Component> {
        self.groups.iter().flat_map(|group| &group.components)
    }
}

impl Code {
    pub fn block(&self, id: impl Into<ElementId>) -> CodeBlock {
        const KINDS: [CodeTokenKind; 5] = [
            CodeTokenKind::Comment,
            CodeTokenKind::Number,
            CodeTokenKind::Function,
            CodeTokenKind::Keyword,
            CodeTokenKind::String,
        ];
        let tokens = self
            .colors
            .as_chunks()
            .0
            .iter()
            .map(|&[start, end, kind]| CodeToken::new(start..end, KINDS[kind]));
        CodeBlock::new(id, self.text.clone())
            .language(self.language.clone())
            .tokens(tokens)
    }
}
