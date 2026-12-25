using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.Gallery;

/// <summary>Shows the texts of the documentation. A link to a component opens its page.</summary>
sealed class DocElements(Action<string> open)
{
    static readonly CfCodeTokenKind[] kinds =
        [CfCodeTokenKind.Comment, CfCodeTokenKind.Constant, CfCodeTokenKind.Function, CfCodeTokenKind.Keyword, CfCodeTokenKind.String];

    public static TextBlock Heading(string text, int level, CfHeadingSize size) =>
        new() { Text = text, Heading = level, HeadingSize = size, TextWrapping = TextWrapping.Wrap };

    /// <summary>A title with its content.</summary>
    public static StackPanel Section(string title, UIElement content) => new()
    {
        Gap = CfGap.Sm,
        Children = { Heading(title, 2, CfHeadingSize.Md), content },
    };

    public static HyperlinkButton External(string text, string address) =>
        new() { Content = text, NavigateUri = new(address), IsExternal = true };

    public HyperlinkButton Link(string page)
    {
        var link = new HyperlinkButton { Content = page };
        // A screen reader says the kind of the control after the name, and "Link link" says nothing.
        if (page == "Link") AutomationProperties.SetName(link, "Link component");
        link.Click += (_, _) => open(page);
        return link;
    }

    /// <summary>A paragraph. The start is strong.</summary>
    public CfProseText Text(DocSpan[] spans, string start = "")
    {
        var paragraph = new Paragraph();
        if (start.Length > 0) paragraph.Inlines.Add(new Bold { Inlines = { new Run { Text = start } } });
        foreach (var span in spans) paragraph.Inlines.Add(Inline(span));
        return new() { Blocks = { paragraph } };
    }

    Inline Inline(DocSpan span)
    {
        var run = new Run { Text = span.Text };
        if (span.Code) CfProseText.SetIsCode(run, true);
        if (span is { Component: null, Url: null }) return run;
        var link = new Hyperlink { Inlines = { run } };
        if (span.Component is { } name) link.Click += (_, _) => open(name);
        else link.NavigateUri = new(span.Url!);
        return link;
    }

    public CfProse Prose(IEnumerable<DocBlock> blocks)
    {
        var prose = new CfProse { Size = CfProseSize.Full };
        foreach (var block in blocks)
        {
            prose.Children.Add(block.Kind switch
            {
                "heading" => Heading(string.Concat(block.Content!.Select(span => span.Text)), 2, CfHeadingSize.Md),
                "paragraph" => Text(block.Content!),
                "list" => List(block.Items!),
                "code" => Code(block.Code!),
                _ => throw new InvalidDataException($"docs.json has the unknown block {block.Kind}."),
            });
        }
        return prose;
    }

    public CfProseList List(IEnumerable<DocItem> items)
    {
        var list = new CfProseList();
        foreach (var item in items)
        {
            var row = new CfProseItem { Blocks = { Text(item.Content) } };
            if (item.Items is { Length: > 0 } inner) row.Blocks.Add(List(inner));
            list.Children.Add(row);
        }
        return list;
    }

    public static CfCodeBlock Code(DocCode code) =>
        new() { Code = code.Text, LanguageName = code.Language, Highlighter = (_, _) => Tokens(code) };

    static List<CfCodeToken> Tokens(DocCode code)
    {
        var tokens = new List<CfCodeToken>();
        var end = 0;
        foreach (var part in code.Colors.Chunk(3))
        {
            if (part[0] > end) tokens.Add(new(code.Text[end..part[0]]));
            tokens.Add(new(code.Text[part[0]..part[1]], kinds[part[2]]));
            end = part[1];
        }
        if (end < code.Text.Length) tokens.Add(new(code.Text[end..]));
        return tokens;
    }
}
