//! Links from a note to people, notes, tasks, and files, such as `#note/parts`.

use markdown::{ParseOptions, mdast::Node, to_mdast};

use crate::{
    router::Route,
    types::{Id, Person},
};

/// The page of an address such as `#note/parts`.
pub fn route(address: &str) -> Option<Route> {
    let (kind, id) = address.strip_prefix('#')?.split_once('/')?;
    match kind {
        "person" => Some(Route::person(id)),
        "note" => Some(Route::note(id)),
        "task" => Some(Route::task(id)),
        "file" => Some(Route::file(id)),
        _ => None,
    }
}

/// Whether the text has a link to the note.
pub fn links_to_note(text: &str, note: &str) -> bool {
    text.contains(&format!("(#note/{note})"))
}

/// Whether the text has a link to the file or shows it.
pub fn uses_file(text: &str, file: &str) -> bool {
    text.contains(&format!("(#file/{file})")) || text.contains(&format!("(files/{file})"))
}

/// Turns `@Mira` into a link, except in code.
pub fn link_people(text: &str, people: &[Person]) -> String {
    // The parts with odd numbers are between backticks.
    let parts = text.split('`').enumerate().map(|(index, part)| {
        if index % 2 == 1 {
            return part.to_string();
        }
        let mut names = part.split('@');
        let mut result = names.next().unwrap_or_default().to_string();
        for rest in names {
            let end = rest
                .find(|char: char| !char.is_alphabetic())
                .unwrap_or(rest.len());
            let (name, after) = rest.split_at(end);
            let person = people
                .iter()
                .find(|person| person.first_name().to_lowercase() == name.to_lowercase());
            match person {
                Some(person) => {
                    let (name, id) = (person.first_name(), &person.id);
                    result += &format!("[@{name}](#person/{id}){after}");
                }
                None => result += &format!("@{rest}"),
            }
        }
        result
    });
    parts.collect::<Vec<_>>().join("`")
}

/// The text without Markdown, for the search.
pub fn plain_text(source: &str) -> String {
    fn add(node: &Node, text: &mut String) {
        match node {
            Node::Text(node) => text.push_str(&node.value),
            Node::InlineCode(node) => text.push_str(&node.value),
            Node::Code(node) => text.push_str(&node.value),
            _ => {}
        }
        for child in node.children().into_iter().flatten() {
            add(child, text);
        }
        let block = matches!(
            node,
            Node::Paragraph(_) | Node::Heading(_) | Node::Code(_) | Node::TableCell(_)
        );
        if block {
            text.push(' ');
        }
    }
    let mut text = String::new();
    if let Ok(document) = to_mdast(source, &ParseOptions::gfm()) {
        add(&document, &mut text);
    }
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// The part of a text around the first word of a search.
pub fn excerpt(text: &str, query: &str) -> String {
    const LENGTH: usize = 100;
    let lower = text.to_lowercase();
    let word = query.split_whitespace().next().unwrap_or_default();
    let found = lower.find(&word.to_lowercase()).unwrap_or(0);
    let chars: Vec<char> = text.chars().collect();
    let place = lower[..found].chars().count().min(chars.len());
    let start = if place < 40 {
        0
    } else {
        let from = place - 30;
        let space = chars[from..].iter().position(|char| *char == ' ');
        space.map_or(from, |space| from + space + 1)
    };
    let end = (start + LENGTH).min(chars.len());
    let part: String = chars[start..end].iter().collect();
    format!(
        "{}{part}{}",
        if start > 0 { "…" } else { "" },
        if end < chars.len() { "…" } else { "" }
    )
}

/// Tells if all words of a search are in the texts.
pub fn matches(query: &str, texts: &[&str]) -> bool {
    let text = texts.join(" ").to_lowercase();
    query
        .to_lowercase()
        .split_whitespace()
        .all(|word| text.contains(word))
}

/// The ID in the address of a picture such as `files/wiring`.
pub fn picture(address: &str) -> Option<Id> {
    Some(address.strip_prefix("files/")?.to_string().into())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::Presence;

    #[test]
    fn names_become_links_but_not_in_code() {
        let person = Person {
            id: "mira".into(),
            name: "Mira Holt".into(),
            role: "".into(),
            presence: Presence::Online,
        };
        assert_eq!(
            link_people("@mira, @Bo and `@Mira`", &[person]),
            "[@Mira](#person/mira), @Bo and `@Mira`"
        );
        assert_eq!(route("#person/mira"), Some(Route::person("mira")));
        assert_eq!(route("#top"), None);
    }

    #[test]
    fn a_search_shows_the_text_around_the_word() {
        let text = plain_text("## Case\n\nTwo **drafts**:\n\n| A | B |\n| --- | --- |\n| 1 | 2 |");
        assert_eq!(text, "Case Two drafts: A B 1 2");
        assert!(matches("DRAFTS case", &[&text]));
        let long = "word ".repeat(30) + "needle end";
        let found = excerpt(&long, "needle");
        assert!(found.starts_with("…word") && found.ends_with("needle end"));
    }
}
