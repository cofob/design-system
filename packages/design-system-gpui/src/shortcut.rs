//! The text of keyboard shortcuts.

const APPLE: bool = cfg!(any(target_os = "macos", target_os = "ios"));

/// The text of a shortcut such as `mod+shift+d`: `Ctrl+Shift+D`, or `⌘⇧D` on Apple platforms.
///
/// The modifiers are `mod`, `ctrl`, `alt`, `shift`, and `meta`. `g o` is G and then O. Other text stays as it is.
pub(crate) fn format(shortcut: &str) -> String {
    format_for(shortcut, APPLE)
}

/// The same shortcut as a key binding. A single key has none, because a text field needs it.
pub(crate) fn binding(shortcut: &str) -> Option<String> {
    binding_for(shortcut, APPLE)
}

fn binding_for(shortcut: &str, apple: bool) -> Option<String> {
    let (modifiers, key) = match shortcut.strip_suffix("++") {
        Some(modifiers) => (modifiers, "+"),
        None => shortcut.rsplit_once('+')?,
    };
    let mut keys = String::new();
    for modifier in modifiers.split('+') {
        keys += match modifier.trim() {
            "mod" | "meta" if apple => "cmd-",
            "mod" | "ctrl" => "ctrl-",
            "alt" => "alt-",
            "shift" => "shift-",
            _ => return None,
        };
    }
    let key = key.trim().to_lowercase();
    Some(keys + key.strip_prefix("arrow").unwrap_or(&key))
}

fn format_for(shortcut: &str, apple: bool) -> String {
    let keys = keys_for(shortcut, apple);
    keys.names
        .join(match (keys.sequence, apple && keys.portable) {
            (true, _) => " ",
            (false, true) => "",
            (false, false) => "+",
        })
}

/// The names of the keys of a shortcut.
pub(crate) struct Keys {
    pub(crate) names: Vec<String>,
    /// The keys follow each other.
    pub(crate) sequence: bool,
    portable: bool,
}

pub(crate) fn keys(shortcut: &str) -> Keys {
    keys_for(shortcut, APPLE)
}

fn keys_for(shortcut: &str, apple: bool) -> Keys {
    let steps: Vec<&str> = shortcut.split(' ').collect();
    if steps.len() > 1 && steps.iter().all(|step| step.chars().count() == 1) {
        return Keys {
            names: steps.into_iter().map(capitalize).collect(),
            sequence: true,
            portable: false,
        };
    }
    // The last key can be a plus sign, as in `mod++`.
    let mut parts: Vec<&str> = match shortcut.strip_suffix("++") {
        Some(modifiers) => modifiers.split('+').chain(["+"]).collect(),
        None => shortcut.split('+').collect(),
    };
    parts.iter_mut().for_each(|part| *part = part.trim());
    let portable = parts[..parts.len() - 1]
        .iter()
        .any(|part| modifier(part, apple).is_some());
    let names = parts
        .iter()
        .map(|part| {
            let name = modifier(part, apple).or_else(|| arrow(part));
            match name {
                Some(name) => name.to_string(),
                None if portable => capitalize(part),
                None => part.to_string(),
            }
        })
        .collect();
    Keys {
        names,
        sequence: false,
        portable,
    }
}

/// The text that screen readers read for keys. Signs and short names become words.
pub(crate) fn spoken<'a>(keys: impl IntoIterator<Item = &'a str>, separator: &str) -> String {
    let joiner = if separator.chars().any(char::is_alphabetic) {
        format!(" {} ", separator.trim())
    } else {
        " ".to_string()
    };
    let words: Vec<&str> = keys
        .into_iter()
        .map(|key| {
            KEY_NAMES
                .iter()
                .find(|(sign, _)| *sign == key.to_lowercase())
                .map_or(key, |(_, name)| name)
        })
        .collect();
    words.join(&joiner)
}

const KEY_NAMES: &[(&str, &str)] = &[
    ("⌘", "Command"),
    ("⌥", "Option"),
    ("⇧", "Shift"),
    ("⌃", "Control"),
    ("⏎", "Enter"),
    ("↵", "Enter"),
    ("↩", "Return"),
    ("⌫", "Backspace"),
    ("⌦", "Delete"),
    ("⎋", "Escape"),
    ("⇥", "Tab"),
    ("⇪", "Caps Lock"),
    ("␣", "Space"),
    ("↑", "Up Arrow"),
    ("↓", "Down Arrow"),
    ("←", "Left Arrow"),
    ("→", "Right Arrow"),
    ("+", "Plus"),
    ("-", "Minus"),
    ("/", "Slash"),
    ("\\", "Backslash"),
    (".", "Period"),
    (",", "Comma"),
    ("?", "Question Mark"),
    ("`", "Backtick"),
    ("[", "Left Bracket"),
    ("]", "Right Bracket"),
    (";", "Semicolon"),
    ("'", "Quote"),
    ("=", "Equals"),
    ("cmd", "Command"),
    ("ctrl", "Control"),
    ("esc", "Escape"),
    ("del", "Delete"),
    ("ins", "Insert"),
    ("pgup", "Page Up"),
    ("pgdn", "Page Down"),
];

fn modifier(part: &str, apple: bool) -> Option<&'static str> {
    let (other, on_apple) = match part {
        "mod" => ("Ctrl", "⌘"),
        "ctrl" => ("Ctrl", "⌃"),
        "meta" => ("Meta", "⌘"),
        "alt" => ("Alt", "⌥"),
        "shift" => ("Shift", "⇧"),
        _ => return None,
    };
    Some(if apple { on_apple } else { other })
}

fn arrow(part: &str) -> Option<&'static str> {
    match part.to_lowercase().as_str() {
        "arrowup" => Some("↑"),
        "arrowdown" => Some("↓"),
        "arrowleft" => Some("←"),
        "arrowright" => Some("→"),
        _ => None,
    }
}

fn capitalize(text: &str) -> String {
    let mut characters = text.chars();
    characters.next().map_or_else(String::new, |first| {
        first.to_uppercase().chain(characters).collect()
    })
}

#[cfg(test)]
mod tests {
    use super::{binding_for, format_for, spoken};

    #[test]
    fn formats_like_the_web() {
        assert_eq!(format_for("mod+shift+d", false), "Ctrl+Shift+D");
        assert_eq!(format_for("mod+shift+d", true), "⌘⇧D");
        assert_eq!(format_for("mod++", false), "Ctrl++");
        assert_eq!(format_for("g o", true), "G O");
        assert_eq!(format_for("Delete", true), "Delete");
        assert_eq!(format_for("alt+ArrowUp", false), "Alt+↑");
    }

    #[test]
    fn bindings_need_a_modifier() {
        let binding = |shortcut| binding_for(shortcut, true);
        assert_eq!(binding("mod+shift+d").as_deref(), Some("cmd-shift-d"));
        assert_eq!(binding("alt+ArrowUp").as_deref(), Some("alt-up"));
        assert_eq!(binding("mod++").as_deref(), Some("cmd-+"));
        assert_eq!(binding("Delete"), None);
        assert_eq!(binding_for("mod+k", false).as_deref(), Some("ctrl-k"));
    }

    #[test]
    fn signs_have_names() {
        assert_eq!(spoken(["Ctrl", "K"], "+"), "Control K");
        assert_eq!(spoken(["G", "N"], "then"), "G then N");
        assert_eq!(spoken(["⌘", "."], "+"), "Command Period");
    }
}
