//! The parts of a Bash command, for its colors.

use std::ops::Range;

/// What a part of code means.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CodeTokenKind {
    Command,
    Comment,
    /// The name of a function or a type.
    Function,
    /// A word of the language.
    Keyword,
    Number,
    Operator,
    Option,
    String,
    Variable,
}

/// A part of code that has a color. The range is in bytes.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct CodeToken {
    pub range: Range<usize>,
    pub kind: CodeTokenKind,
}

impl CodeToken {
    pub fn new(range: Range<usize>, kind: CodeTokenKind) -> Self {
        Self { range, kind }
    }
}

const OPERATORS: [&str; 20] = [
    "2>>", "2>&", "&>>", "<<<", "&&", "||", ";;", ">>", ">&", "<<", "<&", "&>", "2>", "|", ";",
    ">", "<", "&", "(", ")",
];
const PREFIXES: [&str; 6] = ["command", "env", "exec", "sudo", "time", "xargs"];

/// The length of a line break after a backslash at the start of the text.
fn continuation(text: &str) -> Option<usize> {
    ["\\\n", "\\\r\n"]
        .into_iter()
        .find(|start| text.starts_with(start))
        .map(str::len)
}

/// The length of the string that starts with a quotation mark.
fn quoted(text: &str) -> usize {
    let quote = text.chars().next();
    let mut chars = text.char_indices().skip(1);
    while let Some((index, char)) = chars.next() {
        if char == '\\' && quote == Some('"') {
            chars.next();
        } else if Some(char) == quote {
            return index + char.len_utf8();
        }
    }
    text.len()
}

/// The length of the variable or the command that starts with a dollar sign.
fn variable(text: &str) -> usize {
    let rest = &text[1..];
    let pair = match rest.chars().next() {
        Some('{') => ('{', '}'),
        Some('(') => ('(', ')'),
        Some(char) if char.is_ascii_alphabetic() || char == '_' => {
            let end = rest.find(|char: char| !(char.is_ascii_alphanumeric() || char == '_'));
            return 1 + end.unwrap_or(rest.len());
        }
        Some(char) if char.is_ascii_digit() => {
            let end = rest.find(|char: char| !char.is_ascii_digit());
            return 1 + end.unwrap_or(rest.len());
        }
        Some(char) if "?#@*!$-".contains(char) => return 2,
        _ => return 1,
    };
    let mut depth = 0;
    for (index, char) in rest.char_indices() {
        if char == pair.0 {
            depth += 1;
        } else if char == pair.1 {
            depth -= 1;
        }
        if depth == 0 {
            return 1 + index + char.len_utf8();
        }
    }
    text.len()
}

/// The length of a word without quotation marks, variables, and operators.
fn word(text: &str) -> usize {
    let mut chars = text.char_indices();
    while let Some((index, char)) = chars.next() {
        if char.is_whitespace() || "\"'$;|&()<>".contains(char) {
            return index;
        }
        if char == '\\' {
            if continuation(&text[index..]).is_some() {
                return index;
            }
            chars.next();
        }
    }
    text.len()
}

fn is_assignment(word: &str) -> bool {
    word.split_once('=').is_some_and(|(name, _)| {
        name.starts_with(|char: char| char.is_ascii_alphabetic() || char == '_')
            && name
                .chars()
                .all(|char| char.is_ascii_alphanumeric() || char == '_')
    })
}

fn is_number(word: &str) -> bool {
    let digits = |text: &str| !text.is_empty() && text.bytes().all(|byte| byte.is_ascii_digit());
    match word.split_once('.') {
        Some((whole, part)) => digits(whole) && digits(part),
        None => digits(word),
    }
}

/// Finds the parts of a Bash command that have a color.
pub fn tokenize_bash_command(source: &str) -> Vec<CodeToken> {
    let mut tokens: Vec<CodeToken> = Vec::new();
    let mut index = 0;
    let mut expects_command = true;
    while let Some(char) = source[index..].chars().next() {
        let rest = &source[index..];
        let previous = source[..index].chars().next_back();
        // A value right after `NAME=`.
        let assigned = tokens.last().is_some_and(|token| {
            token.kind == CodeTokenKind::Variable
                && token.range.end == index
                && is_assignment(&source[token.range.clone()])
        });
        let (length, kind) = if char.is_whitespace() {
            let end = rest.find(|char: char| !char.is_whitespace());
            let length = end.unwrap_or(rest.len());
            expects_command |= rest[..length].contains('\n');
            (length, None)
        } else if let Some(length) = continuation(rest) {
            (length, None)
        } else if char == '#'
            && previous.is_none_or(|char| char.is_whitespace() || ";|&()".contains(char))
        {
            (
                rest.find('\n').unwrap_or(rest.len()),
                Some(CodeTokenKind::Comment),
            )
        } else if char == '"' || char == '\'' {
            expects_command &= assigned;
            (quoted(rest), Some(CodeTokenKind::String))
        } else if char == '$' {
            expects_command &= assigned;
            (variable(rest), Some(CodeTokenKind::Variable))
        } else if let Some(operator) = OPERATORS.into_iter().find(|text| rest.starts_with(text)) {
            expects_command |= ["&&", "||", "|", ";", ";;", "&", "("].contains(&operator);
            (operator.len(), Some(CodeTokenKind::Operator))
        } else {
            let length = word(rest);
            let word = &rest[..length];
            let kind = if is_assignment(word) {
                Some(CodeTokenKind::Variable)
            } else if word.starts_with('-') {
                Some(CodeTokenKind::Option)
            } else if expects_command {
                expects_command = PREFIXES.contains(&word);
                Some(CodeTokenKind::Command)
            } else {
                is_number(word).then_some(CodeTokenKind::Number)
            };
            (length, kind)
        };
        if let Some(kind) = kind {
            match tokens.last_mut() {
                Some(last) if last.kind == kind && last.range.end == index => {
                    last.range.end += length;
                }
                _ => tokens.push(CodeToken::new(index..index + length, kind)),
            }
        }
        index += length;
    }
    tokens
}

#[cfg(test)]
mod tests {
    use super::{CodeTokenKind::*, *};

    fn parts(source: &str) -> Vec<(CodeTokenKind, &str)> {
        tokenize_bash_command(source)
            .into_iter()
            .map(|token| (token.kind, &source[token.range]))
            .collect()
    }

    #[test]
    fn finds_the_parts_of_a_command() {
        assert_eq!(
            parts("sudo npm run build -- --mode \"production\" | head -n 5 # list"),
            [
                (Command, "sudo"),
                (Command, "npm"),
                (Option, "--"),
                (Option, "--mode"),
                (String, "\"production\""),
                (Operator, "|"),
                (Command, "head"),
                (Option, "-n"),
                (Number, "5"),
                (Comment, "# list"),
            ]
        );
    }

    #[test]
    fn an_assignment_comes_before_a_command() {
        assert_eq!(
            parts("A=\"1\" node $B ${C} $(date)"),
            [
                (Variable, "A="),
                (String, "\"1\""),
                (Command, "node"),
                (Variable, "$B"),
                (Variable, "${C}"),
                (Variable, "$(date)"),
            ]
        );
    }

    #[test]
    fn reads_a_text_without_an_end() {
        for source in ["\"open", "${open", "$(open", "$", "\\", "é \"ü", "a \\\n b"] {
            assert!(
                tokenize_bash_command(source)
                    .iter()
                    .all(|token| { source.get(token.range.clone()).is_some() })
            );
        }
    }
}
