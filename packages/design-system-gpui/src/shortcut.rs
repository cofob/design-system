//! The text of keyboard shortcuts.

const APPLE: bool = cfg!(any(target_os = "macos", target_os = "ios"));

/// The text of a shortcut such as `mod+shift+d`: `Ctrl+Shift+D`, or `⌘⇧D` on Apple platforms.
///
/// The modifiers are `mod`, `ctrl`, `alt`, `shift`, and `meta`. `g o` is G and then O. Other text stays as it is.
pub(crate) fn format(shortcut: &str) -> String {
    format_for(shortcut, APPLE)
}

fn format_for(shortcut: &str, apple: bool) -> String {
    let steps: Vec<&str> = shortcut.split(' ').collect();
    if steps.len() > 1 && steps.iter().all(|step| step.chars().count() == 1) {
        return steps
            .iter()
            .map(|step| capitalize(step))
            .collect::<Vec<_>>()
            .join(" ");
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
    let names: Vec<String> = parts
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
    names.join(if apple && portable { "" } else { "+" })
}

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
    use super::format_for;

    #[test]
    fn formats_like_the_web() {
        assert_eq!(format_for("mod+shift+d", false), "Ctrl+Shift+D");
        assert_eq!(format_for("mod+shift+d", true), "⌘⇧D");
        assert_eq!(format_for("mod++", false), "Ctrl++");
        assert_eq!(format_for("g o", true), "G O");
        assert_eq!(format_for("Delete", true), "Delete");
        assert_eq!(format_for("alt+ArrowUp", false), "Alt+↑");
    }
}
