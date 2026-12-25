using System.Text;
using System.Text.RegularExpressions;
using Markdig;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;

namespace Cofob.DesignSystem;

/// <summary>The formats of a part of a line.</summary>
readonly record struct RichTextStyle(bool IsBold = false, bool IsItalic = false, bool IsCode = false, string? Link = null);

/// <summary>A number of characters with the same formats.</summary>
readonly record struct RichTextRun(int Length, RichTextStyle Style);

enum RichTextKind
{
    Paragraph,
    Heading,
    Bullet,
    Number,
}

/// <summary>A paragraph, a heading, or an item of a list. It does not change.</summary>
sealed class RichTextLine
{
    public static readonly RichTextLine Empty = new("", Array.Empty<RichTextRun>(), RichTextKind.Paragraph);

    public RichTextLine(string text, IEnumerable<RichTextRun> runs, RichTextKind kind, int level = 0)
    {
        (Text, Kind, Level) = (text, kind, level);
        var merged = new List<RichTextRun>();
        foreach (var run in runs.Where(run => run.Length > 0))
        {
            if (merged.Count > 0 && merged[^1].Style == run.Style) merged[^1] = run with { Length = merged[^1].Length + run.Length };
            else merged.Add(run);
        }
        Runs = [.. merged];
    }

    public string Text { get; }

    public RichTextRun[] Runs { get; }

    public RichTextKind Kind { get; }

    /// <summary>From 1 to 6 for a heading, and 0 for the others.</summary>
    public int Level { get; }

    public bool IsList => Kind is RichTextKind.Bullet or RichTextKind.Number;

    public RichTextLine With(RichTextKind kind, int level = 0) => new(Text, Runs, kind, level);

    public RichTextLine Slice(int start, int end)
    {
        var runs = new List<RichTextRun>();
        var offset = 0;
        foreach (var run in Runs)
        {
            var length = Math.Min(end, offset + run.Length) - Math.Max(start, offset);
            if (length > 0) runs.Add(run with { Length = length });
            offset += run.Length;
        }
        return new(Text[start..end], runs, Kind, Level);
    }

    public RichTextLine Add(RichTextLine next) => new(Text + next.Text, Runs.Concat(next.Runs), Kind, Level);

    public RichTextLine Map(int start, int end, Func<RichTextStyle, RichTextStyle> change)
    {
        var middle = Slice(start, end);
        middle = new(middle.Text, middle.Runs.Select(run => run with { Style = change(run.Style) }), Kind, Level);
        return Slice(0, start).Add(middle).Add(Slice(end, Text.Length));
    }

    /// <summary>The style of the character at a position.</summary>
    public RichTextStyle StyleAt(int position)
    {
        foreach (var run in Runs)
        {
            if (position < run.Length) return run.Style;
            position -= run.Length;
        }
        return default;
    }

    public IEnumerable<(string Text, RichTextStyle Style)> Parts()
    {
        var offset = 0;
        foreach (var run in Runs)
        {
            yield return (Text.Substring(offset, run.Length), run.Style);
            offset += run.Length;
        }
    }
}

/// <summary>
/// The text of a <see cref="CfRichTextEditor"/>. It does not change, so the history of the editor keeps the old ones. A position
/// counts the characters and one more for the end of each line, as RichEditBox does.
/// </summary>
sealed partial class RichText(IReadOnlyList<RichTextLine> lines)
{
    static readonly MarkdownPipeline pipeline = new MarkdownPipelineBuilder().Build();

    public IReadOnlyList<RichTextLine> Lines { get; } = lines.Count == 0 ? new[] { RichTextLine.Empty } : lines;

    public string Text => field ??= string.Join('\r', Lines.Select(line => line.Text));

    /// <summary>The line of a position, and the position in that line.</summary>
    public (int Line, int Offset) Locate(int position)
    {
        for (var index = 0; ; index++)
        {
            if (position <= Lines[index].Text.Length || index == Lines.Count - 1) return (index, Math.Min(position, Lines[index].Text.Length));
            position -= Lines[index].Text.Length + 1;
        }
    }

    public int StartOf(int line) => Lines.Take(line).Sum(own => own.Text.Length + 1);

    /// <summary>The first and the last line of a selection. A selection that ends before the first character of a line is not in it.</summary>
    public (int First, int Last) LinesOf(int start, int end)
    {
        var (first, last) = (Locate(start).Line, Locate(end));
        return (first, last.Offset == 0 && last.Line > first ? last.Line - 1 : last.Line);
    }

    /// <summary>
    /// The style of a new text in place of a part. It continues the text before it, but a link does not grow at its end.
    /// </summary>
    public RichTextStyle StyleFor(int start, int end)
    {
        var (index, offset) = Locate(start);
        var line = Lines[index];
        if (end > start && offset < line.Text.Length) return line.StyleAt(offset);
        if (offset == 0) return line.StyleAt(0) with { Link = null };
        var before = line.StyleAt(offset - 1);
        return offset < line.Text.Length && line.StyleAt(offset).Link == before.Link ? before : before with { Link = null };
    }

    /// <summary>Puts a text in place of a part. A new line continues a list, and the line after a heading is a paragraph.</summary>
    public RichText Replace(int start, int end, string text, RichTextStyle style)
    {
        var ((first, from), (last, to)) = (Locate(start), Locate(end));
        var (head, tail) = (Lines[first].Slice(0, from), Lines[last].Slice(to, Lines[last].Text.Length));
        // An empty line that is deleted does not change the next one.
        if (text.Length == 0 && first != last && Lines[first].Text.Length == 0) head = head.With(tail.Kind, tail.Level);
        var parts = text.Split('\r');
        var added = new List<RichTextLine>();
        for (var index = 0; index < parts.Length; index++)
        {
            var line = new RichTextLine(parts[index], new RichTextRun[] { new(parts[index].Length, style) }, RichTextKind.Paragraph);
            var (kind, level) = (head.Kind, head.Level);
            if (index > 0 && !head.IsList)
            {
                // The second half of a heading is still one.
                var isHalf = index == parts.Length - 1 && tail.Text.Length > 0;
                (kind, level) = isHalf ? (tail.Kind, tail.Level) : (RichTextKind.Paragraph, 0);
            }
            if (index == 0) line = head.Add(line);
            if (index == parts.Length - 1) line = line.Add(tail);
            // Enter before a heading makes an empty paragraph.
            if (index == 0 && parts.Length > 1 && head.Kind == RichTextKind.Heading && line.Text.Length == 0) (kind, level) = (RichTextKind.Paragraph, 0);
            added.Add(line.With(kind, level));
        }
        return Splice(first, last, added);
    }

    /// <summary>Puts lines in place of a part, and gives the position after them.</summary>
    public (RichText Text, int End) Replace(int start, int end, RichText lines)
    {
        var next = Replace(start, end, "", default);
        var (index, offset) = next.Locate(start);
        var line = next.Lines[index];
        var (head, tail) = (line.Slice(0, offset), line.Slice(offset, line.Text.Length));
        var added = lines.Lines.ToList();
        if (added.Count == 1 && added[0].Kind == RichTextKind.Paragraph)
        {
            return (next.Splice(index, index, new[] { head.Add(added[0]).Add(tail) }), start + added[0].Text.Length);
        }
        if (head.Text.Length > 0) added.Insert(0, head);
        if (tail.Text.Length > 0) added.Add(tail);
        var length = added.Sum(own => own.Text.Length + 1) - 1 - (tail.Text.Length > 0 ? tail.Text.Length + 1 : 0);
        return (next.Splice(index, index, added), next.StartOf(index) + length);
    }

    public RichText Map(int start, int end, Func<RichTextStyle, RichTextStyle> change)
    {
        var ((first, from), (last, to)) = (Locate(start), Locate(end));
        return Splice(first, last, Enumerable.Range(first, last - first + 1).Select(index =>
            Lines[index].Map(index == first ? from : 0, index == last ? to : Lines[index].Text.Length, change)).ToArray());
    }

    /// <summary>All characters of a part have a style. A part without characters has none.</summary>
    public bool All(int start, int end, Func<RichTextStyle, bool> test)
    {
        var ((first, from), (last, to)) = (Locate(start), Locate(end));
        var runs = Enumerable.Range(first, last - first + 1).SelectMany(index =>
            Lines[index].Slice(index == first ? from : 0, index == last ? to : Lines[index].Text.Length).Runs).ToArray();
        return runs.Length > 0 && runs.All(run => test(run.Style));
    }

    public RichText SetKind(int start, int end, RichTextKind kind, int level = 0)
    {
        var (first, last) = LinesOf(start, end);
        return Splice(first, last, Enumerable.Range(first, last - first + 1).Select(index => Lines[index].With(kind, level)).ToArray());
    }

    /// <summary>The link around a position, or the link of the whole part.</summary>
    public (int Start, int End, string Url)? LinkAt(int start, int end)
    {
        var (index, offset) = Locate(start);
        var line = Lines[index];
        if (Locate(end).Line != index) return null;
        var begin = StartOf(index);
        foreach (var run in Links(line))
        {
            var isInside = start == end ? run.Start <= offset && offset <= run.End : run.Start <= offset && offset + end - start <= run.End;
            if (isInside) return (begin + run.Start, begin + run.End, run.Url);
        }
        return null;

        static IEnumerable<(int Start, int End, string Url)> Links(RichTextLine line)
        {
            (int Start, int End, string? Url) open = default;
            foreach (var run in line.Runs)
            {
                if (run.Style.Link == open.Url) open.End += run.Length;
                else
                {
                    if (open.Url is not null) yield return (open.Start, open.End, open.Url);
                    open = (open.End, open.End + run.Length, run.Style.Link);
                }
            }
            if (open.Url is not null) yield return (open.Start, open.End, open.Url);
        }
    }

    RichText Splice(int first, int last, IReadOnlyList<RichTextLine> added) =>
        new(Lines.Take(first).Concat(added).Concat(Lines.Skip(last + 1)).ToArray());

    /// <summary>
    /// What a person changed. A repeated character fits at several places, and the cursor after the change says which one it is.
    /// </summary>
    public static (int Start, int Removed, string Added) Diff(string old, string text, int cursor)
    {
        var end = Math.Clamp(text.Length - cursor, 0, Math.Min(old.Length, text.Length));
        if (!old.AsSpan(old.Length - end).SequenceEqual(text.AsSpan(text.Length - end)))
        {
            var shortest = Math.Min(old.Length, text.Length);
            for (end = 0; end < shortest && old[^(end + 1)] == text[^(end + 1)]; end++)
            {
            }
        }
        var start = 0;
        while (start < Math.Min(old.Length, text.Length) - end && old[start] == text[start]) start++;
        return (start, old.Length - end - start, text[start..^end]);
    }

    /// <summary>A sign at the start of a paragraph and a space make a heading or a list.</summary>
    public static (RichTextKind Kind, int Level)? KindOf(string start) => start switch
    {
        "- " or "* " or "+ " => (RichTextKind.Bullet, 0),
        "1. " or "1) " => (RichTextKind.Number, 0),
        _ when start.Length is > 1 and < 8 && start[^1] == ' ' && start[..^1].All(sign => sign == '#') => (RichTextKind.Heading, start.Length - 1),
        _ => null,
    };

    /// <summary>
    /// Reads Markdown. Of a quote, a code block, a table, an image, and a list in a list, only the text stays.
    /// </summary>
    public static RichText Parse(string markdown)
    {
        var lines = new List<RichTextLine>();
        foreach (var block in Markdig.Markdown.Parse(markdown, pipeline)) Read(block, RichTextKind.Paragraph);
        return new(lines);

        void Read(Block block, RichTextKind kind)
        {
            switch (block)
            {
                case HeadingBlock heading:
                    lines.Add(Line(heading.Inline, RichTextKind.Heading, heading.Level));
                    break;
                case ListBlock list:
                    foreach (var item in list.Cast<ListItemBlock>())
                    {
                        var own = list.IsOrdered ? RichTextKind.Number : RichTextKind.Bullet;
                        if (item.Count == 0) lines.Add(RichTextLine.Empty.With(own));
                        foreach (var child in item) Read(child, own);
                    }
                    break;
                case ContainerBlock container and not LinkReferenceDefinitionGroup:
                    foreach (var child in container) Read(child, kind);
                    break;
                case ParagraphBlock paragraph:
                    lines.Add(Line(paragraph.Inline, kind, 0));
                    break;
                case LeafBlock { Lines.Count: > 0 } leaf and (CodeBlock or HtmlBlock):
                    var isCode = leaf is CodeBlock;
                    foreach (var line in leaf.Lines.ToString().Split('\n').Select(line => line.TrimEnd('\r')).Where(line => line.Length > 0))
                    {
                        lines.Add(new(line, new RichTextRun[] { new(line.Length, new(IsCode: isCode)) }, kind));
                    }
                    break;
            }
        }

        static RichTextLine Line(ContainerInline? inlines, RichTextKind kind, int level)
        {
            var (text, runs, depth) = (new StringBuilder(), new List<RichTextRun>(), 0);
            foreach (var inline in inlines ?? []) Add(inline, default);
            return new(text.ToString(), runs, kind, level);

            void Add(Inline inline, RichTextStyle style)
            {
                switch (inline)
                {
                    case LiteralInline literal: Write(literal.Content.ToString(), style); break;
                    case CodeInline code: Write(code.Content, style with { IsCode = true }); break;
                    case HtmlInline html: Write(html.Tag, style); break;
                    case HtmlEntityInline entity: Write(entity.Transcoded.ToString(), style); break;
                    case AutolinkInline link: Write(link.Url, style with { Link = link.IsEmail ? $"mailto:{link.Url}" : link.Url }); break;
                    case LineBreakInline: Write(" ", style); break;
                    case EmphasisInline emphasis:
                        Children(emphasis, emphasis.DelimiterCount >= 2 ? style with { IsBold = true } : style with { IsItalic = true });
                        break;
                    case LinkInline { IsImage: false } link: Children(link, style with { Link = link.Url }); break;
                    // A sign that starts no format is a part of the text, and the next text is in it.
                    case DelimiterInline sign:
                        Write(sign.ToLiteral(), style);
                        Children(sign, style);
                        break;
                    case ContainerInline container: Children(container, style); break;
                }
            }

            void Children(ContainerInline container, RichTextStyle style)
            {
                // Thousands of open brackets are thousands of levels.
                if (depth == 100)
                {
                    foreach (var child in container) Write(MarkdownText.TextOf(child), style);
                    return;
                }
                depth++;
                foreach (var child in container) Add(child, style);
                depth--;
            }

            void Write(string part, RichTextStyle style)
            {
                part = part.Replace('\r', ' ').Replace('\n', ' ');
                text.Append(part);
                runs.Add(new(part.Length, style));
            }
        }
    }

    /// <summary>Writes Markdown. It has no empty paragraphs and headings.</summary>
    public string ToMarkdown()
    {
        var result = new StringBuilder();
        var last = (RichTextKind?)null;
        var number = 1;
        foreach (var line in Lines)
        {
            if (!line.IsList && string.IsNullOrWhiteSpace(line.Text)) continue;
            if (last is not null) result.Append(last == line.Kind && line.IsList ? "\n" : "\n\n");
            number = last == line.Kind ? number + 1 : 1;
            var sign = line.Kind switch
            {
                RichTextKind.Heading => new string('#', line.Level) + " ",
                RichTextKind.Bullet => "- ",
                RichTextKind.Number => $"{number}. ",
                _ => "",
            };
            result.Append((sign + Content(line).Trim(' ', '\t')).TrimEnd(' '));
            last = line.Kind;
        }
        return result.ToString();
    }

    /// <summary>
    /// Emphasis has several ways to write it, and not each one works next to every character. This takes the first that does.
    /// </summary>
    static string Content(RichTextLine line)
    {
        var text = Write('*', false);
        if (line.Runs.All(run => !run.Style.IsBold && !run.Style.IsItalic) || Reads(text, true)) return text;
        if (Write('_', false) is var other && Reads(other, true)) return other;
        return ((string[])[Write('*', true), Write('_', true)]).FirstOrDefault(own => Reads(own, false))
            // The text is more important than a format that Markdown cannot write here.
            ?? Content(line.Map(0, line.Text.Length, style => style with { IsBold = false, IsItalic = false }));

        string Write(char italic, bool isNarrow)
        {
            var text = Inline([.. line.Parts()], italic, isNarrow);
            // The bracket of a link has to stay one.
            if (line.StyleAt(0).Link is null) text = LineStart.Replace(text, match => match.Value.Insert(match.Groups[1].Index, "\\"));
            return line.Kind == RichTextKind.Heading && text.EndsWith('#') && !text.EndsWith("\\#") ? $"{text[..^1]}\\#" : text;
        }

        bool Reads(string text, bool withStyles) => Parse(text).Lines is [var read] && Letters(read, withStyles).SequenceEqual(Letters(line, withStyles));

        // The spaces can lose their format, and the address of a link can have other characters.
        static IEnumerable<(char, RichTextStyle)> Letters(RichTextLine line, bool withStyles) =>
            from part in line.Parts()
            from letter in part.Text
            where letter != ' '
            select (letter, withStyles ? part.Style with { Link = part.Style.Link is null ? null : "" } : default);
    }

    /// <summary>The sign in the group would start another block at the start of a line.</summary>
    [GeneratedRegex(@"^(?:\d{1,9}(?=[.)](?:\s|$))|(?=[-+](?:\s|$))|(?=#{1,6}(?:\s|$))|(?=>)|(?=~~~)|(?=[-=]+\s*$)|(?=-(?:\s*-){2,}\s*$)|(?=\[(?:\\.|[^\\\]])*\]:))()")]
    private static partial Regex LineStart { get; }

    /// <summary>
    /// A format that several parts have is around all of them, because <c>**a*b***</c> is correct, and <c>**a*****b***</c> is not.
    /// A narrow format has a letter at both ends, because <c>**a:**b</c> is not bold.
    /// </summary>
    static string Inline((string Text, RichTextStyle Style)[] parts, char italic, bool isNarrow, bool isInLink = false)
    {
        var result = new StringBuilder();
        while (parts.Length > 0)
        {
            var style = parts[0].Style;
            var linked = parts.TakeWhile(part => part.Style.Link == style.Link).ToArray();
            var bold = linked.TakeWhile(part => part.Style.IsBold).ToArray();
            var slanted = linked.TakeWhile(part => part.Style.IsItalic).ToArray();
            int count;
            if (style.Link is { } link)
            {
                count = linked.Length;
                var url = Address.Replace(link, match => Uri.EscapeDataString(match.Value));
                // A parenthesis without its pair ends the address.
                if (url.Length == 0 || url.Contains('(') || url.Contains(')')) url = $"<{url}>";
                Around(linked, part => part with { Link = null }, "[", $"]({url})", letter => letter != ' ');
            }
            else if (bold.Length > 0 && bold.Length >= slanted.Length)
            {
                count = bold.Length;
                Around(bold, part => part with { IsBold = false }, "**", "**", IsInner);
            }
            else if (slanted.Length > 0)
            {
                count = slanted.Length;
                Around(slanted, part => part with { IsItalic = false }, $"{italic}", $"{italic}", IsInner);
            }
            else
            {
                count = 1;
                // An exclamation mark before a link makes a picture.
                var isBeforeLink = parts.Length > 1 && parts[1].Style.Link is not null;
                result.Append(style.IsCode ? Code(parts[0].Text) : Escape(parts[0].Text, isBeforeLink, isInLink));
            }
            parts = parts[count..];
        }
        return result.ToString();

        bool IsInner(char letter) => isNarrow ? char.IsLetterOrDigit(letter) : letter != ' ';

        // Markdown has no formats that start or end with a space, so the spaces go outside.
        void Around((string Text, RichTextStyle Style)[] inner, Func<RichTextStyle, RichTextStyle> change, string start, string end, Func<char, bool> isInner)
        {
            var line = new RichTextLine(
                string.Concat(inner.Select(part => part.Text)), inner.Select(part => new RichTextRun(part.Text.Length, change(part.Style))), RichTextKind.Paragraph);
            var (from, to) = (0, line.Text.Length);
            while (from < to && !IsEdge(from)) from++;
            while (to > from && !IsEdge(to - 1)) to--;
            result.Append(Write(0, from, isInLink));
            if (to > from) result.Append(start).Append(Write(from, to, isInLink || start == "[")).Append(end);
            result.Append(Write(to, line.Text.Length, isInLink));

            string Write(int first, int last, bool isInLink) => Inline([.. line.Slice(first, last).Parts()], italic, isNarrow, isInLink);

            // The backtick of a code is not a letter.
            bool IsEdge(int index) => line.StyleAt(index).IsCode ? !isNarrow || start == "[" : isInner(line.Text[index]);
        }
    }

    [GeneratedRegex(@"[\s<>""\\]")]
    private static partial Regex Address { get; }

    /// <summary>The fence is longer than the longest row of backticks in the code.</summary>
    static string Code(string text)
    {
        var fence = new string('`', Backticks.Matches(text).Select(match => match.Length).DefaultIfEmpty(0).Max() + 1);
        var needsSpace = text[0] == '`' || text[^1] == '`' || text[0] == ' ' && text[^1] == ' ' && text.Trim(' ').Length > 0;
        return needsSpace ? $"{fence} {text} {fence}" : fence + text + fence;
    }

    [GeneratedRegex("`+")]
    private static partial Regex Backticks { get; }

    static string Escape(string text, bool isBeforeLink, bool isInLink)
    {
        text = Special.Replace(text, "\\$&");
        // In a link, each bracket could end its text.
        if (isInLink) text = text.Replace("\\]", "]").Replace("[", "\\[").Replace("]", "\\]");
        return isBeforeLink && text.EndsWith('!') ? $"{text[..^1]}\\!" : text;
    }

    /// <summary>
    /// The characters that Markdown would read as a format. A bracket is only one before an address, so <c>[x]</c> stays readable.
    /// </summary>
    [GeneratedRegex(@"[*`]|\\(?=[!-/:-@\[-`{-~]|$)|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])|<(?=[a-zA-Z/!?])|&(?=#?\w+;)|\](?=[(\[]|$)")]
    private static partial Regex Special { get; }

    public string ToHtml()
    {
        var result = new StringBuilder();
        var list = "";
        foreach (var line in Lines)
        {
            var next = line.Kind switch { RichTextKind.Bullet => "ul", RichTextKind.Number => "ol", _ => "" };
            if (next != list)
            {
                if (list.Length > 0) result.Append($"</{list}>");
                if (next.Length > 0) result.Append($"<{next}>");
                list = next;
            }
            var tag = line.Kind switch { RichTextKind.Heading => $"h{line.Level}", RichTextKind.Paragraph => "p", _ => "li" };
            result.Append($"<{tag}>");
            foreach (var (text, style) in line.Parts())
            {
                var html = Html(text);
                if (style.IsCode) html = $"<code>{html}</code>";
                if (style.IsItalic) html = $"<em>{html}</em>";
                if (style.IsBold) html = $"<strong>{html}</strong>";
                if (style.Link is not null) html = $"<a href=\"{Html(style.Link)}\">{html}</a>";
                result.Append(html);
            }
            result.Append($"</{tag}>");
        }
        if (list.Length > 0) result.Append($"</{list}>");
        return result.ToString();

        static string Html(string text) => text.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;").Replace("\"", "&quot;");
    }
}
