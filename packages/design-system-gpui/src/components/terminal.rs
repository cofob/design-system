//! The colors and the links of the output of a terminal.

use gpui::{
    FontStyle, FontWeight, HighlightStyle, Hsla, Rgba, StrikethroughStyle, UnderlineStyle, px,
};

use crate::{
    theme::color,
    tokens::{FONT_WEIGHT_BOLD, Palette},
};

#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum TerminalColor {
    Indexed(u8),
    Rgb(u8, u8, u8),
}

#[derive(Clone, Copy, Debug, PartialEq)]
enum Underline {
    Straight,
    Wavy,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub(crate) struct TerminalStyle {
    foreground: Option<TerminalColor>,
    background: Option<TerminalColor>,
    underline_color: Option<TerminalColor>,
    underline: Option<Underline>,
    bold: bool,
    dim: bool,
    italic: bool,
    inverse: bool,
    pub(crate) concealed: bool,
    strikethrough: bool,
}

/// A text with one style.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct TerminalToken {
    pub(crate) text: String,
    pub(crate) style: TerminalStyle,
    pub(crate) href: Option<String>,
}

impl TerminalStyle {
    pub(crate) fn highlight(&self, palette: &Palette) -> HighlightStyle {
        let text = |color: TerminalColor| color.resolve(palette, false);
        let background = |color: TerminalColor| color.resolve(palette, true);
        let (foreground, fill) = if self.inverse {
            (
                Some(self.background.map_or(color(palette.canvas), background)),
                Some(self.foreground.map_or(color(palette.text_muted), text)),
            )
        } else {
            (self.foreground.map(text), self.background.map(background))
        };
        HighlightStyle {
            color: foreground,
            background_color: fill,
            font_weight: self.bold.then_some(FontWeight(FONT_WEIGHT_BOLD)),
            font_style: self.italic.then_some(FontStyle::Italic),
            underline: self.underline.map(|underline| UnderlineStyle {
                thickness: px(1.),
                color: self.underline_color.map(text),
                wavy: underline == Underline::Wavy,
            }),
            strikethrough: self.strikethrough.then(|| StrikethroughStyle {
                thickness: px(1.),
                color: None,
            }),
            fade_out: self.dim.then_some(0.18),
        }
    }

    fn set_color(&mut self, code: u16, color: Option<TerminalColor>) {
        let Some(color) = color else { return };
        match code {
            38 => self.foreground = Some(color),
            48 => self.background = Some(color),
            _ => self.underline_color = Some(color),
        }
    }

    fn apply(&mut self, code: u16) {
        match code {
            0 => *self = Self::default(),
            1 => self.bold = true,
            2 => self.dim = true,
            3 => self.italic = true,
            4 | 21 => self.underline = Some(Underline::Straight),
            7 => self.inverse = true,
            8 => self.concealed = true,
            9 => self.strikethrough = true,
            22 => (self.bold, self.dim) = (false, false),
            23 => self.italic = false,
            24 => self.underline = None,
            27 => self.inverse = false,
            28 => self.concealed = false,
            29 => self.strikethrough = false,
            30..=37 => self.foreground = Some(TerminalColor::Indexed(code as u8 - 30)),
            39 => self.foreground = None,
            40..=47 => self.background = Some(TerminalColor::Indexed(code as u8 - 40)),
            49 => self.background = None,
            59 => self.underline_color = None,
            90..=97 => self.foreground = Some(TerminalColor::Indexed(code as u8 - 82)),
            100..=107 => self.background = Some(TerminalColor::Indexed(code as u8 - 92)),
            _ => {}
        }
    }

    /// Reads the parameters of the sequence that ends with `m`.
    fn apply_all(&mut self, parameters: &str) {
        // Private sequences have the same last byte.
        if parameters.contains(|char: char| !(char.is_ascii_digit() || ":;".contains(char))) {
            return;
        }
        let number = |text: &str| text.parse::<u16>().ok();
        let mut groups = parameters.split(';');
        while let Some(group) = groups.next() {
            if let Some((code, rest)) = group.split_once(':') {
                let parts: Vec<&str> = rest.split(':').collect();
                match number(code).unwrap_or(0) {
                    4 => {
                        self.underline = match parts[0] {
                            "0" => None,
                            "3" => Some(Underline::Wavy),
                            _ => Some(Underline::Straight),
                        }
                    }
                    code @ (38 | 48 | 58) => {
                        let color = match parts[0] {
                            "5" => parts.get(1).and_then(|part| indexed(part)),
                            "2" if parts.len() >= 4 => {
                                let last = &parts[parts.len() - 3..];
                                rgb(last[0], last[1], last[2])
                            }
                            _ => None,
                        };
                        self.set_color(code, color);
                    }
                    code => self.apply(code),
                }
                continue;
            }
            match number(if group.is_empty() { "0" } else { group }) {
                Some(code @ (38 | 48 | 58)) => {
                    let mut next = || groups.next().unwrap_or_default();
                    let color = match next() {
                        "5" => indexed(next()),
                        "2" => rgb(next(), next(), next()),
                        _ => None,
                    };
                    self.set_color(code, color);
                }
                Some(code) => self.apply(code),
                None => {}
            }
        }
    }
}

fn indexed(index: &str) -> Option<TerminalColor> {
    index.parse().ok().map(TerminalColor::Indexed)
}

fn rgb(red: &str, green: &str, blue: &str) -> Option<TerminalColor> {
    Some(TerminalColor::Rgb(
        red.parse().ok()?,
        green.parse().ok()?,
        blue.parse().ok()?,
    ))
}

impl TerminalColor {
    fn resolve(self, palette: &Palette, background: bool) -> Hsla {
        let of = |red: u8, green: u8, blue: u8| {
            let part = |value: u8| f32::from(value) / 255.;
            Rgba {
                r: part(red),
                g: part(green),
                b: part(blue),
                a: 1.,
            }
            .into()
        };
        match self {
            Self::Rgb(red, green, blue) => of(red, green, blue),
            Self::Indexed(index @ 0..16) => color(if background {
                backgrounds(palette)[usize::from(index)]
            } else {
                foregrounds(palette)[usize::from(index)]
            }),
            Self::Indexed(index @ 232..) => {
                let level = 8 + (index - 232) * 10;
                of(level, level, level)
            }
            Self::Indexed(index) => {
                const LEVELS: [u8; 6] = [0, 95, 135, 175, 215, 255];
                let level = |index: u8| LEVELS[usize::from(index % 6)];
                let index = index - 16;
                of(level(index / 36), level(index / 6), level(index))
            }
        }
    }
}

macro_rules! colors {
    ($name:ident: $($field:ident)*) => {
        fn $name(palette: &Palette) -> [u32; 16] {
            [$(palette.$field),*]
        }
    };
}
colors!(foregrounds:
    terminal_foreground_0 terminal_foreground_1 terminal_foreground_2 terminal_foreground_3
    terminal_foreground_4 terminal_foreground_5 terminal_foreground_6 terminal_foreground_7
    terminal_foreground_8 terminal_foreground_9 terminal_foreground_10 terminal_foreground_11
    terminal_foreground_12 terminal_foreground_13 terminal_foreground_14 terminal_foreground_15);
colors!(backgrounds:
    terminal_background_0 terminal_background_1 terminal_background_2 terminal_background_3
    terminal_background_4 terminal_background_5 terminal_background_6 terminal_background_7
    terminal_background_8 terminal_background_9 terminal_background_10 terminal_background_11
    terminal_background_12 terminal_background_13 terminal_background_14 terminal_background_15);

const ESCAPE: char = '\u{1b}';
const BELL: char = '\u{7}';
const TERMINATOR: char = '\u{9c}';

/// The length of the parameters of a sequence and its last character, and whether the sequence is complete.
fn sequence(text: &str, first_final: char) -> (usize, bool) {
    for (index, char) in text.char_indices() {
        if (first_final..='~').contains(&char) {
            return (index + 1, true);
        }
        if !(' '..='?').contains(&char) {
            return (index, false);
        }
    }
    (text.len(), false)
}

/// The end of the content of a string and the end of the string, or where the search for the end stopped.
fn string_end(text: &str, allows_bell: bool) -> Result<(usize, usize), usize> {
    for (index, char) in text.char_indices() {
        if char == TERMINATOR || (allows_bell && char == BELL) {
            return Ok((index, index + char.len_utf8()));
        }
        if char == ESCAPE {
            let ends = text[index..].starts_with("\u{1b}\\");
            return if ends {
                Ok((index, index + 2))
            } else {
                Err(index)
            };
        }
    }
    Err(text.len())
}

fn safe_link(url: &str) -> Option<String> {
    let start = url.to_ascii_lowercase();
    let allowed = ["http:", "https:", "mailto:"];
    let known = allowed.iter().any(|protocol| start.starts_with(protocol));
    let clean = !url.contains(|char: char| char <= ' ' || char == '\u{7f}');
    (known && clean).then(|| url.to_string())
}

/// Reads the colors and the links. It ignores the sequences that move the cursor.
pub(crate) fn tokenize(source: &str) -> Vec<TerminalToken> {
    let mut tokens: Vec<TerminalToken> = Vec::new();
    let mut style = TerminalStyle::default();
    let mut href: Option<String> = None;
    let mut rest = source;
    // A string without an end stays in the text. The search does not read the same text again.
    let mut open_until = [0, 0];
    while !rest.is_empty() {
        let is_control = |char: char| {
            char == ESCAPE || matches!(char, '\u{90}' | '\u{98}' | '\u{9b}'..='\u{9f}')
        };
        let control = rest.find(is_control).unwrap_or(rest.len());
        let text: String = rest[..control]
            .chars()
            .filter(|char| matches!(char, '\t' | '\n') || !char.is_control())
            .collect();
        if !text.is_empty() {
            match tokens.last_mut() {
                Some(last) if last.style == style && last.href == href => last.text += &text,
                _ => tokens.push(TerminalToken {
                    text,
                    style: style.clone(),
                    href: href.clone(),
                }),
            }
        }
        rest = &rest[control..];
        let Some(marker) = rest.chars().next() else {
            break;
        };
        rest = &rest[marker.len_utf8()..];
        let kind = match marker {
            ESCAPE => match rest.chars().next() {
                Some(next @ ('[' | ']' | 'P' | '^' | '_' | 'X')) => {
                    rest = &rest[1..];
                    next
                }
                _ => {
                    rest = &rest[sequence(rest, '0').0..];
                    continue;
                }
            },
            '\u{9b}' => '[',
            '\u{9d}' => ']',
            _ => 'P',
        };
        if kind == '[' {
            let (length, complete) = sequence(rest, '@');
            if complete && let Some(parameters) = rest[..length].strip_suffix('m') {
                style.apply_all(parameters);
            }
            rest = &rest[length..];
            continue;
        }
        let start = source.len() - rest.len();
        let open_until = &mut open_until[usize::from(kind == ']')];
        if start < *open_until {
            continue;
        }
        match string_end(rest, kind == ']') {
            Ok((content, end)) => {
                let link = rest[..content].strip_prefix("8;");
                if kind == ']'
                    && let Some((_, url)) = link.and_then(|link| link.split_once(';'))
                {
                    href = safe_link(url);
                }
                rest = &rest[end..];
            }
            Err(end) => *open_until = start + end,
        }
    }
    tokens
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_colors_and_links() {
        let tokens = tokenize(
            "\u{1b}[32mok\u{1b}[0m 212\n\u{1b}[1;31mfailed\u{1b}[0m \
             \u{1b}]8;;https://example.com\u{7}report\u{1b}]8;;\u{7}",
        );
        let texts: Vec<&str> = tokens.iter().map(|token| token.text.as_str()).collect();
        assert_eq!(texts, ["ok", " 212\n", "failed", " ", "report"]);
        assert_eq!(tokens[0].style.foreground, Some(TerminalColor::Indexed(2)));
        assert!(tokens[2].style.bold);
        assert_eq!(tokens[4].href.as_deref(), Some("https://example.com"));
    }

    #[test]
    fn reads_long_colors() {
        let color = |source: &str| tokenize(&format!("\u{1b}[{source}mx"))[0].style.foreground;
        assert_eq!(color("38;5;196"), Some(TerminalColor::Indexed(196)));
        assert_eq!(color("38;2;1;2;3"), Some(TerminalColor::Rgb(1, 2, 3)));
        assert_eq!(color("38:2::1:2:3"), Some(TerminalColor::Rgb(1, 2, 3)));
        assert_eq!(color("38;5;999"), None);
        assert_eq!(color(">4;2"), None);
    }

    #[test]
    fn keeps_the_text_of_broken_sequences() {
        let text = |source: &str| {
            tokenize(source)
                .into_iter()
                .map(|token| token.text)
                .collect::<String>()
        };
        assert_eq!(text("a\u{1b}[2Jb"), "ab");
        assert_eq!(text("a\u{1b}(Bb"), "ab");
        assert_eq!(text("a\u{1b}[31"), "a");
        assert_eq!(text("a\u{1b}]8;;open"), "a8;;open");
        assert_eq!(text("a\u{1b}Pdata\u{1b}\\b"), "ab");
        assert_eq!(text("a\u{1b}[é"), "aé");
    }

    #[test]
    fn opens_only_known_protocols() {
        let link = |url: &str| tokenize(&format!("\u{1b}]8;;{url}\u{7}x"))[0].href.clone();
        assert_eq!(link("javascript:alert(1)"), None);
        assert_eq!(
            link("mailto:a@example.com").as_deref(),
            Some("mailto:a@example.com")
        );
    }
}
