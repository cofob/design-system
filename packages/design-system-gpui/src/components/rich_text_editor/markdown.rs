//! The part of Markdown that a [`super::RichTextEditor`] reads and changes. All functions work on plain text.

use std::ops::Range;

/// A format inside a line.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum Mark {
    Bold,
    Italic,
    Code,
    Link,
}

/// The format of a whole line.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum Block {
    Text,
    Heading(u8),
    Bullet,
    Ordered(u32),
    /// A line of a code block, which has no formats.
    Code,
}

/// A text with a mark on both sides.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct Span {
    pub(super) mark: Mark,
    pub(super) open: Range<usize>,
    pub(super) close: Range<usize>,
}

impl Span {
    pub(super) fn content(&self) -> Range<usize> {
        self.open.end..self.close.start
    }

    fn whole(&self) -> Range<usize> {
        self.open.start..self.close.end
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct Line {
    /// The line without its end.
    pub(super) range: Range<usize>,
    pub(super) block: Block,
    /// The spaces and the sign at the start, such as `## ` or `- `.
    pub(super) prefix: Range<usize>,
    indent: usize,
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub(super) struct Document {
    pub(super) lines: Vec<Line>,
    pub(super) spans: Vec<Span>,
}

/// A change of the text and the selection after it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct Edit {
    pub(super) range: Range<usize>,
    pub(super) text: String,
    pub(super) selection: Range<usize>,
}

fn covers(outer: &Range<usize>, inner: &Range<usize>) -> bool {
    outer.start <= inner.start && inner.end <= outer.end
}

pub(super) fn parse(text: &str) -> Document {
    let mut document = Document::default();
    let (mut start, mut in_code) = (0, false);
    for line in text.split('\n') {
        let (indent, sign, block) = prefix(line);
        let fence = line[indent..].starts_with("```");
        let code = in_code || fence;
        in_code ^= fence;
        let prefix = if code { 0 } else { sign };
        document.lines.push(Line {
            range: start..start + line.len(),
            block: if code { Block::Code } else { block },
            prefix: start..start + prefix,
            indent,
        });
        if !code {
            inline(&line[prefix..], start + prefix, true, &mut document.spans);
        }
        start += line.len() + 1;
    }
    document
}

/// The number of spaces, the length of the whole prefix, and the format of a line.
fn prefix(line: &str) -> (usize, usize, Block) {
    let rest = line.trim_start_matches([' ', '\t']);
    let indent = line.len() - rest.len();
    let bytes = rest.as_bytes();
    let space = |index: usize| bytes.get(index) == Some(&b' ');
    let same = |test: fn(&u8) -> bool| bytes.iter().take_while(|byte| test(byte)).count();
    let hashes = same(|byte| *byte == b'#');
    if (1..=6).contains(&hashes) && space(hashes) && indent <= 3 {
        return (indent, indent + hashes + 1, Block::Heading(hashes as u8));
    }
    if matches!(bytes.first(), Some(b'-' | b'+' | b'*')) && space(1) {
        return (indent, indent + 2, Block::Bullet);
    }
    let digits = same(u8::is_ascii_digit);
    if (1..=9).contains(&digits)
        && matches!(bytes.get(digits), Some(b'.' | b')'))
        && space(digits + 1)
    {
        let number = rest[..digits].parse().unwrap_or(1);
        return (indent, indent + digits + 2, Block::Ordered(number));
    }
    (indent, 0, Block::Text)
}

/// Stars or underscores in a row.
struct Run {
    range: Range<usize>,
    length: usize,
    symbol: u8,
    opens: bool,
    closes: bool,
}

/// Finds the formats in a line, with the rules of CommonMark for stars and underscores.
fn inline(text: &str, offset: usize, links: bool, spans: &mut Vec<Span>) {
    let bytes = text.as_bytes();
    let run_end = |start: usize| {
        let symbol = bytes[start];
        start
            + bytes[start..]
                .iter()
                .take_while(|byte| **byte == symbol)
                .count()
    };
    let push = |mark, open: Range<usize>, close: Range<usize>, spans: &mut Vec<Span>| {
        spans.push(Span {
            mark,
            open: open.start + offset..open.end + offset,
            close: close.start + offset..close.end + offset,
        });
    };
    let mut openers: Vec<Run> = Vec::new();
    let mut index = 0;
    while index < bytes.len() {
        match bytes[index] {
            b'\\' => index += 2,
            b'`' => {
                let end = run_end(index);
                let mut close = end;
                while close < bytes.len() {
                    if bytes[close] != b'`' {
                        close += 1;
                        continue;
                    }
                    let close_end = run_end(close);
                    if close_end - close == end - index {
                        push(Mark::Code, index..end, close..close_end, spans);
                        break;
                    }
                    close = close_end;
                }
                index = if close < bytes.len() {
                    run_end(close)
                } else {
                    end
                };
            }
            // A picture stays as text.
            b'!' if bytes.get(index + 1) == Some(&b'[') => {
                index = link(bytes, index + 1).map_or(index + 2, |(_, end)| end);
            }
            b'[' if links => match link(bytes, index) {
                Some((label_end, end)) => {
                    push(Mark::Link, index..index + 1, label_end..end, spans);
                    let label = index + 1..label_end;
                    inline(&text[label.clone()], offset + label.start, false, spans);
                    index = end;
                }
                None => index += 1,
            },
            symbol @ (b'*' | b'_') => {
                let end = run_end(index);
                let kind = |character: Option<char>| match character {
                    Some(character) if !character.is_whitespace() => {
                        (false, !character.is_alphanumeric())
                    }
                    _ => (true, false),
                };
                let (space_before, sign_before) = kind(text[..index].chars().next_back());
                let (space_after, sign_after) = kind(text[end..].chars().next());
                let left = !space_after && (!sign_after || space_before || sign_before);
                let right = !space_before && (!sign_before || space_after || sign_after);
                let word = symbol == b'_';
                let mut run = Run {
                    range: index..end,
                    length: end - index,
                    symbol,
                    opens: left && (!word || !right || sign_before),
                    closes: right && (!word || !left || sign_after),
                };
                while run.closes && !run.range.is_empty() {
                    let fits = |opener: &Run| {
                        opener.symbol == symbol
                            && (!(opener.closes || run.opens)
                                || !(opener.length + run.length).is_multiple_of(3)
                                || opener.length.is_multiple_of(3) && run.length.is_multiple_of(3))
                    };
                    let Some(place) = openers.iter().rposition(fits) else {
                        break;
                    };
                    openers.truncate(place + 1);
                    let opener = &mut openers[place];
                    let bold = opener.range.len() >= 2 && run.range.len() >= 2;
                    let (mark, size) = if bold {
                        (Mark::Bold, 2)
                    } else {
                        (Mark::Italic, 1)
                    };
                    let open = opener.range.end - size..opener.range.end;
                    let close = run.range.start..run.range.start + size;
                    opener.range.end = open.start;
                    run.range.start = close.end;
                    if opener.range.is_empty() {
                        openers.pop();
                    }
                    push(mark, open, close, spans);
                }
                if run.opens && !run.range.is_empty() {
                    openers.push(run);
                }
                index = end;
            }
            _ => index += 1,
        }
    }
}

/// The end of the label and the end of a link that starts here.
fn link(bytes: &[u8], start: usize) -> Option<(usize, usize)> {
    let closing = |start: usize, open: u8, close: u8| {
        let (mut depth, mut index) = (0_usize, start);
        while index < bytes.len() {
            match bytes[index] {
                b'\\' => index += 1,
                byte if byte == open => depth += 1,
                byte if byte == close => {
                    depth -= 1;
                    if depth == 0 {
                        return Some(index);
                    }
                }
                _ => {}
            }
            index += 1;
        }
        None
    };
    let label_end = closing(start, b'[', b']')?;
    if label_end == start + 1 || bytes.get(label_end + 1) != Some(&b'(') {
        return None;
    }
    let end = closing(label_end + 1, b'(', b')')?;
    Some((label_end, end + 1))
}

/// Puts changes into the text. They are in order and do not overlap.
fn apply(text: &str, changes: &[(Range<usize>, String)], selection: Range<usize>) -> Option<Edit> {
    let range = changes.first()?.0.start..changes.last()?.0.end;
    let mut result = String::new();
    let mut end = range.start;
    for (change, new) in changes {
        result.push_str(&text[end..change.start]);
        result.push_str(new);
        end = change.end;
    }
    // New text at the start of the selection is before it, and new text at its end is after it.
    let place = |at: usize, is_end: bool| {
        let mut moved = at;
        for (change, new) in changes {
            if change.end < at || change.end == at && !(is_end && change.is_empty()) {
                moved = moved + new.len() - change.len();
            } else if change.start < at {
                moved = moved - (at - change.start) + new.len();
            }
        }
        moved
    };
    let start = place(selection.start, false);
    let end = if selection.is_empty() {
        start
    } else {
        place(selection.end, true).max(start)
    };
    Some(Edit {
        range,
        text: result,
        selection: start..end,
    })
}

impl Document {
    fn touched(&self, selection: &Range<usize>) -> Range<usize> {
        let first = self
            .lines
            .partition_point(|line| line.range.end < selection.start);
        let last = self
            .lines
            .partition_point(|line| line.range.start <= selection.end);
        first..last.max(first + 1)
    }

    /// The format of the line with the start of the selection.
    pub(super) fn block(&self, selection: &Range<usize>) -> Block {
        self.lines[self.touched(selection).start].block
    }

    /// The innermost format of this kind around a range.
    fn around(&self, mark: Mark, range: &Range<usize>) -> Option<&Span> {
        self.spans
            .iter()
            .filter(|span| span.mark == mark && covers(&span.content(), range))
            .min_by_key(|span| span.content().len())
    }

    /// The selected text of each line, without spaces and marks at its ends.
    fn selected(&self, text: &str, selection: &Range<usize>) -> Vec<Range<usize>> {
        self.lines[self.touched(selection)]
            .iter()
            .filter(|line| line.block != Block::Code)
            .filter_map(|line| {
                let start = selection.start.max(line.prefix.end);
                let end = selection.end.min(line.range.end);
                let part = text.get(start..end)?;
                let left = part.trim_start();
                let start = start + part.len() - left.len();
                let mut range = start..start + left.trim_end().len();
                // A mark at an end is a part of the format next to it.
                while let Some(span) = self.spans.iter().find(|span| {
                    let ends = span.open.start == range.start || span.close.end == range.end;
                    ends && covers(&span.whole(), &range) && !covers(&span.content(), &range)
                }) {
                    let content = span.content();
                    range = range.start.clamp(content.start, content.end)
                        ..range.end.clamp(content.start, content.end);
                }
                (!range.is_empty()).then_some(range)
            })
            .collect()
    }

    /// Whether the selection or the caret has the format.
    pub(super) fn is_active(&self, text: &str, selection: &Range<usize>, mark: Mark) -> bool {
        if selection.is_empty() {
            return self.around(mark, selection).is_some()
                || self.empty_pair(text, selection.start, mark).is_some();
        }
        let parts = self.selected(text, selection);
        !parts.is_empty() && parts.iter().all(|part| self.around(mark, part).is_some())
    }

    /// Adds the format to the selection, or removes it.
    pub(super) fn toggle(&self, text: &str, selection: Range<usize>, mark: Mark) -> Option<Edit> {
        if selection.is_empty() {
            return self.toggle_at_caret(text, selection.start, mark);
        }
        let active = self.is_active(text, &selection, mark);
        let mut changes = Vec::new();
        for part in self.selected(text, &selection) {
            match self.around(mark, &part) {
                Some(span) if active => self.remove(text, span, part, &mut changes),
                Some(_) => {}
                None => self.add(text, part, mark, &mut changes),
            }
        }
        apply(text, &changes, selection)
    }

    /// Two marks with nothing between them but the caret.
    fn empty_pair(&self, text: &str, caret: usize, mark: Mark) -> Option<Range<usize>> {
        // The caret can also be in the middle of a mark.
        let inside = |sign: &Range<usize>| sign.start < caret && caret < sign.end;
        if self
            .spans
            .iter()
            .any(|span| inside(&span.open) || inside(&span.close))
        {
            return None;
        }
        let sign = sign(mark)?;
        let symbol = sign.chars().next()?;
        let before = text[..caret].len() - text[..caret].trim_end_matches(symbol).len();
        let after = text[caret..].len() - text[caret..].trim_start_matches(symbol).len();
        let fits = before == after && (before == sign.len() || before == 3 && symbol == '*');
        fits.then(|| caret - sign.len()..caret + sign.len())
    }

    fn toggle_at_caret(&self, text: &str, caret: usize, mark: Mark) -> Option<Edit> {
        if self.block(&(caret..caret)) == Block::Code {
            return None;
        }
        if let Some(span) = self.around(mark, &(caret..caret)) {
            let changes = [
                (span.open.clone(), String::new()),
                (span.close.clone(), String::new()),
            ];
            return apply(text, &changes, caret..caret);
        }
        if let Some(pair) = self.empty_pair(text, caret, mark) {
            return Some(Edit {
                selection: pair.start..pair.start,
                range: pair,
                text: String::new(),
            });
        }
        let sign = sign(mark)?;
        Some(Edit {
            range: caret..caret,
            text: sign.repeat(2),
            selection: caret + sign.len()..caret + sign.len(),
        })
    }

    /// Removes the format from a part. The text next to the part keeps it.
    fn remove(
        &self,
        text: &str,
        span: &Span,
        mut part: Range<usize>,
        changes: &mut Vec<(Range<usize>, String)>,
    ) {
        let content = span.content();
        // The part grows over the marks around it that are inside of the format.
        while let Some(inner) = self
            .spans
            .iter()
            .find(|inner| inner.content() == part && covers(&content, &inner.whole()))
        {
            part = inner.whole();
        }
        let left = text[content.start..part.start].trim_end().len();
        let right = text[part.end..content.end].trim_start().len();
        if left == 0 {
            changes.push((span.open.clone(), String::new()));
        } else {
            let end = content.start + left;
            changes.push((end..end, text[span.close.clone()].into()));
        }
        if right == 0 {
            changes.push((span.close.clone(), String::new()));
        } else {
            let start = content.end - right;
            changes.push((start..start, text[span.open.clone()].into()));
        }
    }

    fn add(
        &self,
        text: &str,
        part: Range<usize>,
        mark: Mark,
        changes: &mut Vec<(Range<usize>, String)>,
    ) {
        let Some(sign) = sign(mark) else { return };
        // Inside of code the marks need more signs than the code has.
        let sign = match mark {
            Mark::Code => sign.repeat(longest_run(&text[part.clone()], '`') + 1),
            _ => sign.to_string(),
        };
        // Formats of the same kind become one.
        let mut old: Vec<&Span> = self
            .spans
            .iter()
            .filter(|span| {
                let whole = span.whole();
                span.mark == mark && whole.start < part.end && part.start < whole.end
            })
            .collect();
        old.sort_by_key(|span| span.open.start);
        let first = old.first().filter(|span| span.open.start <= part.start);
        let last = old.last().filter(|span| span.close.end >= part.end);
        if first.is_none() {
            changes.push((part.start..part.start, sign.clone()));
        }
        let mut signs: Vec<Range<usize>> = old
            .iter()
            .flat_map(|span| [span.open.clone(), span.close.clone()])
            .collect();
        signs.sort_by_key(|sign| sign.start);
        let kept = [first.map(|span| &span.open), last.map(|span| &span.close)];
        let removed = signs.into_iter().filter(|sign| !kept.contains(&Some(sign)));
        changes.extend(removed.map(|sign| (sign, String::new())));
        if last.is_none() {
            changes.push((part.end..part.end, sign));
        }
    }

    /// The address of the link around the selection.
    pub(super) fn link<'a>(&self, text: &'a str, selection: &Range<usize>) -> Option<&'a str> {
        let part = self.selected(text, selection).into_iter().next();
        let span = self.around(Mark::Link, &part.unwrap_or_else(|| selection.clone()))?;
        text.get(span.close.start + 2..span.close.end - 1)
    }

    /// Changes the address of a link, makes the selection a link, or writes a new link.
    pub(super) fn set_link(&self, text: &str, selection: Range<usize>, url: &str) -> Option<Edit> {
        let parts = self.selected(text, &selection);
        let place = parts.first().cloned().unwrap_or_else(|| selection.clone());
        if let Some(span) = self.around(Mark::Link, &place) {
            let address = span.close.start + 2..span.close.end - 1;
            return apply(text, &[(address, url.into())], selection);
        }
        if self.block(&selection) == Block::Code {
            return None;
        }
        if parts.is_empty() {
            let caret = selection.end;
            let label = url.replace('[', "\\[").replace(']', "\\]");
            let new = format!("[{label}]({url})");
            return Some(Edit {
                range: caret..caret,
                selection: caret + new.len()..caret + new.len(),
                text: new,
            });
        }
        let changes: Vec<_> = parts
            .into_iter()
            .flat_map(|part| {
                [
                    (part.start..part.start, "[".to_string()),
                    (part.end..part.end, format!("]({url})")),
                ]
            })
            .collect();
        apply(text, &changes, selection)
    }

    pub(super) fn remove_link(&self, text: &str, selection: Range<usize>) -> Option<Edit> {
        let part = self.selected(text, &selection).into_iter().next();
        let span = self.around(Mark::Link, &part.unwrap_or_else(|| selection.clone()))?;
        let changes = [
            (span.open.clone(), String::new()),
            (span.close.clone(), String::new()),
        ];
        apply(text, &changes, selection)
    }

    /// Gives the selected lines a format. The same list format again gives plain text.
    pub(super) fn set_block(
        &self,
        text: &str,
        selection: Range<usize>,
        block: Block,
    ) -> Option<Edit> {
        let touched = self.touched(&selection);
        let one = touched.len() == 1;
        let lines: Vec<(usize, &Line)> = touched
            .map(|index| (index, &self.lines[index]))
            .filter(|(_, line)| line.block != Block::Code)
            .filter(|(_, line)| one || !text[line.range.clone()].trim().is_empty())
            .collect();
        let list = |line: &Line| match block {
            Block::Bullet => line.block == Block::Bullet,
            Block::Ordered(_) => matches!(line.block, Block::Ordered(_)),
            _ => false,
        };
        let remove = lines.iter().all(|(_, line)| list(line));
        // A list goes on with the number of the line above it.
        let mut number = lines
            .first()
            .and_then(|(index, _)| self.lines.get(index.checked_sub(1)?))
            .map_or(0, |line| match line.block {
                Block::Ordered(number) => number,
                _ => 0,
            });
        let mut last = None;
        let mut changes: Vec<(Range<usize>, String)> = lines
            .into_iter()
            .map(|(index, line)| {
                let indent_end = line.range.start + line.indent;
                let indent = line.range.start..indent_end;
                let new = match block {
                    _ if remove => String::new(),
                    Block::Heading(level) => format!("{} ", "#".repeat(level.into())),
                    Block::Bullet => format!("{}- ", &text[indent]),
                    Block::Ordered(_) => {
                        number += 1;
                        last = Some((index, line.indent, number));
                        format!("{}{number}. ", &text[indent])
                    }
                    Block::Text | Block::Code => String::new(),
                };
                let end = line.prefix.end.max(indent_end);
                (line.range.start..end, new)
            })
            .collect();
        if let Some((index, indent, number)) = last {
            self.renumber(index + 1, indent, number, &mut changes);
        }
        changes.retain(|(range, new)| text[range.clone()] != **new);
        apply(text, &changes, selection)
    }

    /// Counts on in the lines of the same list.
    fn renumber(
        &self,
        from: usize,
        indent: usize,
        mut number: u32,
        changes: &mut Vec<(Range<usize>, String)>,
    ) {
        for line in &self.lines[from.min(self.lines.len())..] {
            if line.indent > indent {
                continue;
            }
            let Block::Ordered(old) = line.block else {
                break;
            };
            if line.indent < indent {
                break;
            }
            number += 1;
            let start = line.prefix.start + indent;
            // The number, without the point and the space after it.
            let digits = start..line.prefix.end - 2;
            if old != number {
                changes.push((digits, number.to_string()));
            }
        }
    }

    /// What Enter does in a list: a new item, or the end of the list in an empty item.
    pub(super) fn enter(&self, text: &str, selection: Range<usize>) -> Option<Edit> {
        let index = self.touched(&selection).start;
        let line = &self.lines[index];
        let next = match line.block {
            Block::Bullet => None,
            Block::Ordered(number) => Some(number.saturating_add(1)),
            _ => return None,
        };
        if selection.start < line.prefix.end {
            return None;
        }
        if selection.is_empty() && text[line.prefix.end..line.range.end].trim().is_empty() {
            // Text directly below an item belongs to the item, so an empty line stays between them.
            let after_text = index
                .checked_sub(1)
                .is_some_and(|before| !text[self.lines[before].range.clone()].trim().is_empty());
            let new = if after_text { "\n" } else { "" };
            let caret = line.range.start + new.len();
            return Some(Edit {
                range: line.range.clone(),
                text: new.into(),
                selection: caret..caret,
            });
        }
        let sign = line.prefix.start + line.indent..line.prefix.end;
        let sign = match next {
            None => text[sign].to_string(),
            Some(next) => format!("{next}{}", &text[sign.end - 2..sign.end]),
        };
        let indent = &text[line.range.start..line.range.start + line.indent];
        let new = format!("\n{indent}{sign}");
        let caret = selection.start + new.len();
        let last = self.touched(&selection).end;
        let mut changes = vec![(selection, new)];
        if let Some(next) = next {
            self.renumber(last, line.indent, next, &mut changes);
        }
        let mut edit = apply(text, &changes, caret..caret)?;
        edit.selection = caret..caret;
        Some(edit)
    }
}

fn sign(mark: Mark) -> Option<&'static str> {
    match mark {
        Mark::Bold => Some("**"),
        Mark::Italic => Some("*"),
        Mark::Code => Some("`"),
        Mark::Link => None,
    }
}

fn longest_run(text: &str, symbol: char) -> usize {
    let mut longest = 0;
    let mut run = 0;
    for character in text.chars() {
        run = if character == symbol { run + 1 } else { 0 };
        longest = longest.max(run);
    }
    longest
}

/// The address that a person means. None is an address that the links of the editor do not allow.
pub(super) fn complete_url(input: &str, protocols: &[impl AsRef<str>]) -> Option<String> {
    let input = input.trim();
    if input.is_empty() {
        return None;
    }
    // Spaces and control characters do not hide a protocol.
    let scheme = |url: &str| {
        let compact: String = url
            .chars()
            .filter(|character| !character.is_whitespace() && !character.is_control())
            .collect();
        let (scheme, _) = compact.split_once(':')?;
        let mut characters = scheme.chars();
        let starts = characters.next()?.is_ascii_alphabetic();
        let rest = characters.all(|c| c.is_ascii_alphanumeric() || matches!(c, '+' | '.' | '-'));
        (starts && rest).then(|| scheme.to_ascii_lowercase())
    };
    let allowed = |url: &str| {
        scheme(url).is_none_or(|scheme| {
            protocols.iter().any(|protocol| {
                protocol
                    .as_ref()
                    .trim_end_matches(':')
                    .eq_ignore_ascii_case(&scheme)
            })
        })
    };
    let host = input.split(['/', '?', '#']).next().unwrap_or_default();
    let is_domain = |host: &str| {
        let host = host.split(':').next().unwrap_or_default();
        host.split('.').count() > 1
            && host.split('.').all(|part| {
                !part.is_empty()
                    && part
                        .chars()
                        .all(|c| c.is_alphanumeric() || matches!(c, '-' | '_'))
            })
            && host
                .rsplit('.')
                .next()
                .is_some_and(|end| end.len() > 1 && end.chars().all(char::is_alphabetic))
    };
    let url = match input.split_once('@') {
        Some((name, host))
            if !name.is_empty() && !name.contains(['/', ':', ' ', '@']) && is_domain(host) =>
        {
            format!("mailto:{input}")
        }
        // A domain with a port looks like a protocol.
        _ if is_domain(host) => format!("https://{input}"),
        _ => input.to_string(),
    };
    allowed(&url).then(|| {
        url.chars()
            .map(|character| match character {
                ' ' => "%20".to_string(),
                '\t' | '\n' | '\r' => String::new(),
                '<' => "%3C".to_string(),
                '>' => "%3E".to_string(),
                '"' => "%22".to_string(),
                '\\' => "%5C".to_string(),
                '(' => "%28".to_string(),
                ')' => "%29".to_string(),
                character => character.to_string(),
            })
            .collect()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The text without the bars, and the place of the bars.
    fn read(text: &str) -> (String, Range<usize>) {
        let start = text.find('|').unwrap();
        let end = text.rfind('|').unwrap();
        let selection = if start == end {
            start..start
        } else {
            start..end - 1
        };
        (text.replace('|', ""), selection)
    }

    /// The text after a change, with bars around the selection.
    fn change(text: &str, edit: impl Fn(&Document, &str, Range<usize>) -> Option<Edit>) -> String {
        let (mut text, selection) = read(text);
        let edit = edit(&parse(&text), &text, selection).unwrap();
        text.replace_range(edit.range, &edit.text);
        if !edit.selection.is_empty() {
            text.insert(edit.selection.end, '|');
        }
        text.insert(edit.selection.start, '|');
        text
    }

    fn toggle(text: &str, mark: Mark) -> String {
        change(text, |document, text, selection| {
            document.toggle(text, selection, mark)
        })
    }

    fn formats(text: &str) -> Vec<(Mark, &str)> {
        parse(text)
            .spans
            .into_iter()
            .map(|span| (span.mark, &text[span.content()]))
            .collect()
    }

    #[test]
    fn marks_follow_the_rules_of_commonmark() {
        use Mark::{Bold, Code, Italic, Link};
        assert_eq!(
            formats("a **b** _c_ `d`"),
            [(Bold, "b"), (Italic, "c"), (Code, "d")]
        );
        assert_eq!(formats("***ten***"), [(Bold, "ten"), (Italic, "**ten**")]);
        assert_eq!(formats("**a *b* c**"), [(Italic, "b"), (Bold, "a *b* c")]);
        assert_eq!(
            formats("[a **b**](c(d)e) x"),
            [(Link, "a **b**"), (Bold, "b")]
        );
        assert_eq!(formats("`` a`b ``"), [(Code, " a`b ")]);
        assert_eq!(formats("**десять**"), [(Bold, "десять")]);
        for plain in [
            "2 * 3 * 4",
            "snake_case_name",
            r"\*a\*",
            "** a **",
            "**a",
            "`a",
            "[a] (b)",
            "[](a)",
            "![a](b)",
            "```\n**a**\n```",
        ] {
            assert_eq!(formats(plain), [], "{plain}");
        }
    }

    #[test]
    fn lines_have_formats() {
        let blocks: Vec<Block> = parse("## A\n- b\n12) c\n1.5\n#d\n```\n- e\n```\n  * f")
            .lines
            .into_iter()
            .map(|line| line.block)
            .collect();
        assert_eq!(
            blocks,
            [
                Block::Heading(2),
                Block::Bullet,
                Block::Ordered(12),
                Block::Text,
                Block::Text,
                Block::Code,
                Block::Code,
                Block::Code,
                Block::Bullet,
            ]
        );
    }

    #[test]
    fn a_mark_comes_and_goes() {
        for (without, with, mark) in [
            ("at |ten|", "at **|ten|**", Mark::Bold),
            ("в |десять|", "в *|десять|*", Mark::Italic),
            ("**|ten|**", "***|ten|***", Mark::Italic),
            ("*|ten|*", "***|ten|***", Mark::Bold),
            ("|", "**|**", Mark::Bold),
            ("a |", "a `|`", Mark::Code),
        ] {
            assert_eq!(toggle(without, mark), with);
            assert_eq!(toggle(with, mark), without);
        }
        assert_eq!(toggle("a **b|c** d", Mark::Bold), "a b|c d");
        assert_eq!(toggle("| ten |", Mark::Bold), "| **ten** |");
        assert_eq!(toggle("|a`b|", Mark::Code), "``|a`b|``");
    }

    #[test]
    fn a_part_loses_a_mark_and_formats_become_one() {
        assert_eq!(toggle("**a |b| c**", Mark::Bold), "**a** |b| **c**");
        assert_eq!(toggle("**|a| b**", Mark::Bold), "|a| **b**");
        assert_eq!(toggle("|a **b** c|", Mark::Bold), "**|a b c|**");
        assert_eq!(toggle("**a |b** c|", Mark::Bold), "**a |b c|**");
        assert_eq!(toggle("|**a**|", Mark::Bold), "|a|");
    }

    #[test]
    fn lines_get_their_own_marks() {
        let without = "|- one\n\n- two|";
        let with = "|- **one**\n\n- **two|**";
        assert_eq!(toggle(without, Mark::Bold), with);
        assert_eq!(toggle(with, Mark::Bold), without);
        assert_eq!(
            toggle("|- **one**\n- two|", Mark::Bold),
            "|- **one**\n- **two|**"
        );
    }

    #[test]
    fn the_state_follows_the_caret() {
        let active = |text: &str, mark| {
            let (text, selection) = read(text);
            parse(&text).is_active(&text, &selection, mark)
        };
        assert!(active("a **|b**", Mark::Bold));
        assert!(active("a **b|**", Mark::Bold));
        assert!(!active("a **b**|", Mark::Bold));
        assert!(!active("a |**b**", Mark::Bold));
        assert!(!active("a **|b**", Mark::Italic));
        assert!(active("***|b|***", Mark::Italic));
        assert!(active("**|**", Mark::Bold));
        assert!(!active("**|**", Mark::Italic));
        assert!(!active("|a **b**|", Mark::Bold));
        assert!(!active("**a*|*", Mark::Italic));
        assert!(active("[a|b](c)", Mark::Link));
    }

    #[test]
    fn links_change() {
        let set = |text: &str| {
            change(text, |document, text, selection| {
                document.set_link(text, selection, "u")
            })
        };
        assert_eq!(set("a |b|"), "a [|b|](u)");
        assert_eq!(set("a |"), "a [u](u)|");
        assert_eq!(set("[a|b](c)"), "[a|b](u)");
        assert_eq!(
            change("[a|b](c) d", |document, text, selection| document
                .remove_link(text, selection)),
            "a|b d"
        );
        let (text, selection) = read("[a|b](c)");
        assert_eq!(parse(&text).link(&text, &selection), Some("c"));
    }

    #[test]
    fn lines_change_their_format() {
        let set = |text: &str, block| {
            change(text, |document, text, selection| {
                document.set_block(text, selection, block)
            })
        };
        assert_eq!(set("a|b", Block::Heading(2)), "## a|b");
        assert_eq!(set("## a|b", Block::Heading(3)), "### a|b");
        assert_eq!(set("## a|b", Block::Text), "a|b");
        assert_eq!(set("- a|b", Block::Bullet), "a|b");
        assert_eq!(set("# a|b", Block::Bullet), "- a|b");
        assert_eq!(set("|", Block::Bullet), "- |");
        assert_eq!(
            set("|a\n\nb|\n5. c", Block::Ordered(1)),
            "1. |a\n\n2. b|\n3. c"
        );
        assert_eq!(set("1. a\nb|", Block::Ordered(1)), "1. a\n2. b|");
        assert_eq!(set("|1. a\n2. b|", Block::Bullet), "|- a\n- b|");
    }

    #[test]
    fn enter_continues_and_ends_a_list() {
        let enter = |text: &str| {
            change(text, |document, text, selection| {
                document.enter(text, selection)
            })
        };
        assert_eq!(enter("- a|"), "- a\n- |");
        assert_eq!(enter("  * a|b"), "  * a\n  * |b");
        assert_eq!(
            enter("1. a|\n2. b\n   - x\n3. c"),
            "1. a\n2. |\n3. b\n   - x\n4. c"
        );
        assert_eq!(enter("- a\n- |"), "- a\n\n|");
        assert_eq!(enter("- |"), "|");
        assert_eq!(enter("- a|b\n- c|d"), "- a\n- |d");
        let (text, selection) = read("a|");
        assert_eq!(parse(&text).enter(&text, selection), None);
    }

    #[test]
    fn addresses_are_complete_and_allowed() {
        let complete = |url: &str| complete_url(url, &["https", "mailto"]);
        assert_eq!(
            complete("example.com/a b").as_deref(),
            Some("https://example.com/a%20b")
        );
        assert_eq!(complete("localhost:80"), None);
        assert_eq!(
            complete("example.com:80").as_deref(),
            Some("https://example.com:80")
        );
        assert_eq!(
            complete("ada@example.com").as_deref(),
            Some("mailto:ada@example.com")
        );
        assert_eq!(
            complete("https://a.b/(c)").as_deref(),
            Some("https://a.b/%28c%29")
        );
        assert_eq!(complete("/docs").as_deref(), Some("/docs"));
        assert_eq!(complete("java\tscript:alert(1)"), None);
        assert_eq!(complete("http://a.b"), None);
        assert_eq!(complete(" "), None);
    }
}
