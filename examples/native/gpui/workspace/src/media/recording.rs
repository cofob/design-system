//! Reads a terminal recording of asciinema. gpui has no web view for the player, so the app shows the text.

use cofob_design_system::TerminalEntry;
use serde_json::Value;

/// A command and its output with the colors.
#[derive(Debug, PartialEq)]
pub struct Command {
    command: String,
    output: String,
}

impl Command {
    pub fn entry(&self) -> TerminalEntry {
        let entry = TerminalEntry::new(self.command.clone());
        if self.output.is_empty() {
            entry
        } else {
            entry.output(self.output.clone())
        }
    }
}

/// What the terminal shows at the end.
pub fn read(recording: &str) -> Option<Vec<Command>> {
    let mut lines = recording.lines();
    let header: Value = serde_json::from_str(lines.next()?).ok()?;
    header.get("version")?;
    let events = lines.filter_map(|line| serde_json::from_str::<(f64, String, String)>(line).ok());
    let output: String = events
        .filter(|(_, kind, _)| kind == "o")
        .map(|(_, _, text)| text)
        .collect();
    let mut commands: Vec<Command> = Vec::new();
    for line in output.split("\r\n") {
        // A carriage return writes the line again, such as the progress of a download.
        let line = line.rsplit('\r').next().unwrap_or(line);
        let command = command(line);
        if command.is_some() || commands.is_empty() {
            commands.push(Command {
                command: command.unwrap_or_default(),
                output: String::new(),
            });
            continue;
        }
        if let Some(last) = commands.last_mut() {
            if !last.output.is_empty() {
                last.output.push('\n');
            }
            last.output += line;
        }
    }
    // The prompt after the last command.
    commands.retain(|last| !last.command.is_empty() || !last.output.is_empty());
    Some(commands)
}

/// The command after a prompt.
fn command(line: &str) -> Option<String> {
    let mut plain = String::new();
    let mut rest = line;
    while let Some((before, after)) = rest.split_once("\u{1b}[") {
        plain += before;
        let end = after.find(|char: char| char.is_ascii_alphabetic())?;
        rest = &after[end + 1..];
    }
    plain += rest;
    let command = plain.strip_prefix("$ ")?;
    Some(command.trim_end().into())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::media;

    #[test]
    fn a_recording_has_commands() {
        let text = |id| std::str::from_utf8(media::content(id).unwrap()).unwrap();
        assert_eq!(read(text("flash-station")).unwrap().len(), 2);
        let tests = read(text("wind-tests")).unwrap();
        assert_eq!(tests.len(), 1);
        assert_eq!(tests[0].command, "make test T=wind");
        assert!(tests[0].output.ends_with("3 passed, 1 skipped"));
        assert!(read("no recording").is_none());
        assert_eq!(
            command("\u{1b}[36m$\u{1b}[0m make test").as_deref(),
            Some("make test")
        );
    }
}
