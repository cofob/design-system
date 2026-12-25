using System.Text;
using System.Text.RegularExpressions;
using Markdig;
using Markdig.Extensions.Footnotes;
using Markdig.Parsers;
using Markdig.Parsers.Inlines;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;

namespace Cofob.DesignSystem;

/// <summary>The blocks of a Markdown text and the IDs of its headings.</summary>
sealed partial class MarkdownText
{
    static readonly Dictionary<(CfMarkdownFeatures, CfMarkdownHtml, bool), MarkdownPipeline> pipelines = [];

    /// <summary>The blocks, without definitions and footnotes. The key changes if the content of the block changes.</summary>
    public List<(Block Block, string Key)> Blocks { get; } = [];

    public FootnoteGroup? Footnotes { get; }

    /// <summary>The headings with their ID and text, in the order of the document.</summary>
    public Dictionary<HeadingBlock, (string Id, string Text)> Headings { get; } = [];

    /// <summary>The text itself, if it has too many levels for the parser.</summary>
    public string? Plain { get; }

    public MarkdownText(string source, CfMarkdownFeatures features, CfMarkdownHtml html, bool isInline)
    {
        source = source.ReplaceLineEndings("\n");
        MarkdownDocument document;
        try
        {
            document = Markdown.Parse(source, Pipeline(features & ~CfMarkdownFeatures.Images, html, isInline));
        }
        catch (ArgumentException)
        {
            Plain = source;
            return;
        }
        var definitions = string.Join('\n', document.Descendants<LinkReferenceDefinition>().Where(definition => definition is not FootnoteLinkReferenceDefinition)
            .Select(definition => $"{definition.Label}\n{definition.Url}\n{definition.Title}"));
        Footnotes = document.OfType<FootnoteGroup>().FirstOrDefault();
        for (var index = 0; index < document.Count; index++)
        {
            var block = document[index];
            if (block is LinkReferenceDefinitionGroup or LinkReferenceDefinition or FootnoteGroup) continue;
            // The number of a footnote depends on the text before it.
            var isFixed = Footnotes is null;
            var start = Math.Min(block.Span.Start, source.Length);
            var next = document.Skip(index + 1).FirstOrDefault(other => other is not (LinkReferenceDefinitionGroup or FootnoteGroup))?.Span.Start ?? source.Length;
            Blocks.Add((block, isFixed ? $"{definitions}\n{source[start..Math.Clamp(next, start, source.Length)].TrimEnd()}" : ""));
        }
        FindHeadings(document);
    }

    /// <summary>A pipeline is only for reading, so all controls share it.</summary>
    static MarkdownPipeline Pipeline(CfMarkdownFeatures features, CfMarkdownHtml html, bool isInline)
    {
        lock (pipelines)
        {
            if (pipelines.TryGetValue((features, html, isInline), out var pipeline)) return pipeline;
            var builder = new MarkdownPipelineBuilder();
            if (features.HasFlag(CfMarkdownFeatures.Tables) && !isInline) builder.UsePipeTables(new() { RequireHeaderSeparator = true, UseHeaderForColumnCount = true });
            if (features.HasFlag(CfMarkdownFeatures.TaskLists) && !isInline) builder.UseTaskLists();
            if (features.HasFlag(CfMarkdownFeatures.Autolinks)) builder.UseAutoLinks();
            if (features.HasFlag(CfMarkdownFeatures.Footnotes) && !isInline) builder.UseFootnotes();
            if (features.HasFlag(CfMarkdownFeatures.Strikethrough))
                builder.InlineParsers.FindExact<EmphasisInlineParser>()?.EmphasisDescriptors.Add(new('~', 1, 2, true));
            if (html == CfMarkdownHtml.Escape) builder.DisableHtml();
            if (isInline) builder.BlockParsers.RemoveAll(parser => parser is not ParagraphBlockParser);
            return pipelines[(features, html, isInline)] = builder.Build();
        }
    }

    void FindHeadings(MarkdownDocument document)
    {
        var used = new HashSet<string>();
        var counts = new Dictionary<string, int>();
        foreach (var heading in document.Descendants<HeadingBlock>())
        {
            var text = Spaces.Replace(TextOf(heading.Inline), " ").Trim();
            var name = Spaces.Replace(NotInId.Replace(text.ToLowerInvariant(), ""), "-");
            if (name.Length == 0) name = "section";
            var id = name;
            var count = counts.GetValueOrDefault(name, 1);
            for (; !used.Add(id); count++) id = $"{name}-{count}";
            counts[name] = count;
            Headings[heading] = (id, text);
        }
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces { get; }

    [GeneratedRegex(@"[^\p{L}\p{M}\p{N}\p{Pc}\s-]")]
    private static partial Regex NotInId { get; }

    /// <summary>The visible text. It can have thousands of levels, so this does not call itself.</summary>
    public static string TextOf(Markdig.Syntax.Inlines.Inline? inline)
    {
        var text = new StringBuilder();
        var rest = new Stack<Markdig.Syntax.Inlines.Inline>();
        if (inline is not null) rest.Push(inline);
        while (rest.TryPop(out var next))
        {
            switch (next)
            {
                case LiteralInline literal: text.Append(literal.Content.AsSpan()); break;
                case HtmlEntityInline entity: text.Append(entity.Transcoded.AsSpan()); break;
                case CodeInline code: text.Append(code.Content); break;
                case AutolinkInline link: text.Append(link.Url); break;
                case LineBreakInline: text.Append(' '); break;
                case ContainerInline container:
                    if (container is DelimiterInline sign) text.Append(sign.ToLiteral());
                    for (var child = container.LastChild; child is not null; child = child.PreviousSibling) rest.Push(child);
                    break;
            }
        }
        return text.ToString();
    }

    /// <summary>The text of a block that has too many levels.</summary>
    public static string TextOf(Block block) => block switch
    {
        LeafBlock { Inline: { } inline } => TextOf(inline),
        LeafBlock leaf => leaf.Lines.ToString(),
        ContainerBlock container => string.Join('\n', container.Select(TextOf)),
        _ => "",
    };
}

/// <summary>The text after the language of a code block, such as <c>title="app.ts" {1,4-6}</c>.</summary>
readonly partial record struct MarkdownCodeMeta(string Title, string HighlightLines)
{
    [GeneratedRegex("""(?:^|\s)title=(?:"([^"]*)"|'([^']*)')""")]
    private static partial Regex TitlePart { get; }

    [GeneratedRegex(@"(?:^|\s)\{([\d,\s-]+)\}")]
    private static partial Regex LinesPart { get; }

    public static MarkdownCodeMeta Read(string? meta)
    {
        var title = TitlePart.Match(meta ?? "");
        return new(title.Groups[1].Success ? title.Groups[1].Value : title.Groups[2].Value, LinesPart.Match(meta ?? "").Groups[1].Value);
    }
}
