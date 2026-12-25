use std::sync::LazyLock;

pub struct Emoji {
    pub id: &'static str,
    pub label: String,
    pub keywords: &'static str,
}

pub struct EmojiGroup {
    pub label: &'static str,
    pub items: Vec<Emoji>,
}

/// Shown in the menu of a message.
pub const QUICK_REACTIONS: [&str; 6] = ["👍", "❤️", "😂", "🎉", "😮", "🙏"];

/// Each line of the file is an emoji, its name, and other words for the search.
pub static EMOJI: LazyLock<Vec<EmojiGroup>> = LazyLock::new(|| {
    let groups = include_str!("emoji.txt").split("# ").skip(1);
    groups
        .map(|group| {
            let mut lines = group.lines();
            EmojiGroup {
                label: lines.next().unwrap_or_default(),
                items: lines.filter_map(parse).collect(),
            }
        })
        .collect()
});

fn parse(line: &'static str) -> Option<Emoji> {
    let (id, text) = line.split_once(' ')?;
    let (name, keywords) = text.split_once('|')?;
    let mut label = name.to_string();
    label[..1].make_ascii_uppercase();
    Some(Emoji {
        id,
        label,
        keywords,
    })
}

pub fn all_emoji() -> impl Iterator<Item = &'static Emoji> {
    EMOJI.iter().flat_map(|group| &group.items)
}

pub fn emoji_label(id: &str) -> String {
    all_emoji()
        .find(|emoji| emoji.id == id)
        .map_or_else(|| id.to_string(), |emoji| emoji.label.clone())
}
