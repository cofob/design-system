using System.Globalization;
using System.Text.RegularExpressions;
using Markdig.Extensions.Footnotes;
using Markdig.Extensions.Tables;
using Markdig.Extensions.TaskLists;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.UI.Text;
using Block = Markdig.Syntax.Block;
using Inline = Markdig.Syntax.Inlines.Inline;

namespace Cofob.DesignSystem;

/// <summary>Makes the elements for the blocks of one text.</summary>
sealed partial class MarkdownRenderer(CfMarkdown owner, MarkdownText text)
{
    /// <summary>Deeper content is only text. WinUI cannot measure hundreds of elements inside each other.</summary>
    const int maximumDepth = 16;

    /// <summary>The same limit for the formats of a text. Each open bracket is also a level, but it has no element.</summary>
    const int maximumInlineDepth = 32;

    int inlineDepth;

    readonly Dictionary<HeadingBlock, FrameworkElement> headings = [];
    readonly Dictionary<int, Hyperlink> references = [], returns = [];
    readonly Dictionary<int, FrameworkElement> notes = [];

    [GeneratedRegex(@"(?<![\w.+-])[A-Za-z0-9._+-]+@[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.[A-Za-z0-9_-]*[A-Za-z0-9]")]
    private static partial Regex Email { get; }

    public static IEnumerable<HeadingBlock> HeadingsIn(Block block) =>
        block is HeadingBlock heading ? new[] { heading } : block.Descendants<HeadingBlock>();

    public int Level(HeadingBlock heading) => Math.Clamp(heading.Level + owner.HeadingOffset, 1, 6);

    /// <summary>The element of a block, and the elements of the headings in it.</summary>
    public (UIElement? Element, IReadOnlyList<FrameworkElement?> Headings) Make(Block block) =>
        (Make(block, 0), HeadingsIn(block).Select(heading => headings.GetValueOrDefault(heading)).ToArray());

    UIElement? Make(Block block, int depth)
    {
        if (depth > maximumDepth) return Plain(MarkdownText.TextOf(block));
        return block switch
        {
            HeadingBlock heading => Heading(heading),
            ParagraphBlock paragraph => Paragraph(paragraph),
            QuoteBlock quote => Quote(quote, depth),
            ListBlock list => List(list, depth),
            Table table => Table(table),
            CodeBlock code => Code(code),
            ThematicBreakBlock => new CfSeparator(),
            _ => null,
        };
    }

    IEnumerable<UIElement> MakeAll(ContainerBlock block, int depth) => block.Select(child => Make(child, depth + 1)).OfType<UIElement>();

    static CfProseText Plain(string text) => new() { Blocks = { new Paragraph { Inlines = { new Run { Text = text } } } } };

    TextBlock Heading(HeadingBlock block)
    {
        var level = Level(block);
        var element = new TextBlock { IsTextSelectionEnabled = true, TextWrapping = TextWrapping.Wrap };
        Cf.SetHeading(element, level);
        // Smaller than the default sizes, which are for the titles of pages.
        Cf.SetHeadingSize(element, level switch { 1 => CfHeadingSize.Xl, 2 => CfHeadingSize.Lg, 3 => CfHeadingSize.Md, _ => CfHeadingSize.Sm });
        if (block.Inline is { } inline) Write(element.Inlines, inline, isText: true);
        headings[block] = element;
        return element;
    }

    UIElement? Paragraph(ParagraphBlock block)
    {
        if (block.Inline is not { } inline) return null;
        if (Images(inline) is { } images) return images;
        var paragraph = new Paragraph();
        Write(paragraph.Inlines, inline, isText: false);
        return paragraph.Inlines.Count == 0 ? null : new CfProseText { Blocks = { paragraph } };
    }

    UIElement Quote(QuoteBlock block, int depth)
    {
        var children = MakeAll(block, depth).ToArray();
        if (owner.Components.Quote is { } make) return make(children);
        var quote = new CfProseQuote();
        foreach (var child in children) quote.Blocks.Add(child);
        return quote;
    }

    CfProseList List(ListBlock block, int depth)
    {
        var list = new CfProseList
        {
            IsNumbered = block.IsOrdered,
            Start = int.TryParse(block.OrderedStart, NumberStyles.None, CultureInfo.InvariantCulture, out var start) ? start : 1,
            IsLoose = block.IsLoose,
        };
        foreach (var child in block.OfType<ListItemBlock>())
        {
            var item = new CfProseItem();
            if (child.FirstOrDefault() is ParagraphBlock { Inline.FirstChild: TaskList task })
            {
                (item.IsDone, item.DoneLabel, item.OpenLabel) = (task.Checked, owner.Labels.TaskDone, owner.Labels.TaskOpen);
            }
            foreach (var element in MakeAll(child, depth)) item.Blocks.Add(element);
            list.Children.Add(item);
        }
        return list;
    }

    CfProseTable Table(Table block)
    {
        var table = new CfProseTable { IsFramed = true, Label = owner.Labels.Table };
        foreach (var source in block.OfType<TableRow>())
        {
            var row = new CfProseRow { IsHeader = source.IsHeader };
            for (var index = 0; index < source.Count; index++)
            {
                var paragraph = new Paragraph();
                foreach (var part in ((TableCell)source[index]).OfType<LeafBlock>())
                {
                    if (part.Inline is { } inline) Write(paragraph.Inlines, inline, isText: false);
                }
                var alignment = index < block.ColumnDefinitions.Count ? block.ColumnDefinitions[index].Alignment : null;
                row.Children.Add(new CfProseText
                {
                    Blocks = { paragraph },
                    TextAlignment = alignment switch
                    {
                        TableColumnAlign.Center => TextAlignment.Center,
                        TableColumnAlign.Right => TextAlignment.End,
                        _ => TextAlignment.Start,
                    },
                });
            }
            table.Rows.Add(row);
        }
        return table;
    }

    static (string? Language, string? Meta) Info(CodeBlock block) =>
        block is FencedCodeBlock fence ? (fence.Info is { Length: > 0 } info ? info : null, fence.Arguments is { Length: > 0 } meta ? meta : null) : default;

    UIElement Code(CodeBlock block)
    {
        if (owner.Components.Code is { } make) return make(new(block.Lines.ToString(), Info(block).Language, Info(block).Meta));
        var element = new CfCodeBlock();
        Fill(element, block);
        return element;
    }

    public void Fill(CfCodeBlock element, CodeBlock block)
    {
        var ((language, meta), labels) = (Info(block), owner.Labels);
        var (title, lines) = MarkdownCodeMeta.Read(meta);
        (element.LanguageName, element.Title, element.HighlightLines) = (language ?? "", title, lines);
        (element.ShowLanguage, element.IsCopyable) = (owner.ShowLanguage, owner.IsCopyable);
        (element.CopyLabel, element.CopiedLabel, element.CopyErrorLabel) = (labels.Copy, labels.Copied, labels.CopyError);
        AutomationProperties.SetName(element, title.Length > 0 ? title : language is null ? labels.Code : $"{language} {labels.Code}");
        if (element.Highlighter != owner.Highlighter) element.Highlighter = owner.Highlighter;
        element.Code = block.Lines.ToString();
    }

    /// <summary>The list of footnotes, or null.</summary>
    public UIElement? Footnotes()
    {
        if (text.Footnotes is not { Count: > 0 } group) return null;
        var list = new CfProseList { IsNumbered = true };
        foreach (var note in group.OfType<Footnote>())
        {
            var item = new CfProseItem();
            foreach (var element in MakeAll(note, 1)) item.Blocks.Add(element);
            notes[note.Order] = item;
            list.Children.Add(item);
        }
        var prose = new CfProse { IsNote = true, Size = CfProseSize.Full, Children = { list } };
        AutomationProperties.SetName(prose, owner.Labels.Footnotes);
        return new Border { Child = prose, BorderThickness = new(0, 1, 0, 0) }.SetBrush(Border.BorderBrushProperty, CfColor.Border)
            .SetResource(Border.PaddingProperty, "CfSpace4", space => new Thickness(0, (double)space, 0, 0));
    }

    /// <summary>Writes the text. A TextBlock and a link can have no elements, so an image is its alternative text there.</summary>
    public void Write(InlineCollection target, ContainerInline source, bool isText, bool isInLink = false)
    {
        if (inlineDepth == maximumInlineDepth)
        {
            target.Add(new Run { Text = string.Concat(source.Select(MarkdownText.TextOf)) });
            return;
        }
        inlineDepth++;
        var isAfterTask = false;
        foreach (var inline in source)
        {
            if (inline is LiteralInline literal)
            {
                var value = literal.Content.ToString();
                Text(target, isAfterTask ? value.TrimStart() : value, isInLink);
            }
            else Write(target, inline, isText, isInLink);
            isAfterTask = inline is TaskList;
        }
        inlineDepth--;
    }

    void Write(InlineCollection target, Inline inline, bool isText, bool isInLink)
    {
        switch (inline)
        {
            case HtmlEntityInline entity:
                target.Add(new Run { Text = entity.Transcoded.ToString() });
                break;
            case CodeInline code:
                var run = new Run { Text = code.Content };
                CfProseText.SetIsCode(run, true);
                target.Add(run);
                break;
            case LineBreakInline line:
                target.Add(line.IsHard || owner.HasLineBreaks ? new LineBreak() : new Run { Text = " " });
                break;
            case EmphasisInline emphasis:
                var span = new Span();
                if (emphasis.DelimiterChar == '~') span.TextDecorations = TextDecorations.Strikethrough;
                else if (emphasis.DelimiterCount == 2) span.FontWeight = FontWeights.SemiBold;
                else span.FontStyle = FontStyle.Italic;
                Write(span.Inlines, emphasis, isText, isInLink);
                target.Add(span);
                break;
            case FootnoteLink note:
                Footnote(target, note, isInLink);
                break;
            case AutolinkInline link:
                Link(target, link.IsEmail ? "mailto:" + link.Url : link.Url, null, isInLink, inlines => inlines.Add(new Run { Text = link.Url }));
                break;
            case LinkInline { IsImage: true } image:
                if (Address(image) is { } address && !isText && !isInLink) target.Add(new InlineUIContainer { Child = Image(image, address) });
                else if (MarkdownText.TextOf(image) is { Length: > 0 } name) target.Add(new Run { Text = name });
                break;
            case LinkInline link:
                Link(target, link.Url ?? "", link.Title, isInLink, inlines => Write(inlines, link, isText, isInLink: true));
                break;
            case ContainerInline container:
                // A sign that starts no format is a part of the text, and the next text is in it.
                if (container is DelimiterInline sign) target.Add(new Run { Text = sign.ToLiteral() });
                Write(target, container, isText, isInLink);
                break;
        }
    }

    void Text(InlineCollection target, string value, bool isInLink)
    {
        var start = 0;
        if (!isInLink && owner.Features.HasFlag(CfMarkdownFeatures.Autolinks) && value.Contains('@'))
        {
            foreach (Match match in Email.Matches(value))
            {
                if (match.Index > start) target.Add(new Run { Text = value[start..match.Index] });
                Link(target, "mailto:" + match.Value, null, false, inlines => inlines.Add(new Run { Text = match.Value }));
                start = match.Index + match.Length;
            }
        }
        if (start < value.Length) target.Add(new Run { Text = value[start..] });
    }

    void Link(InlineCollection target, string url, string? title, bool isInLink, Action<InlineCollection> write)
    {
        var address = owner.TransformLinkUrl is { } transform ? transform(url) : url;
        var link = isInLink || address is null || !MarkdownUrl.IsAllowed(address, owner.LinkProtocols) ? null : Open(address);
        if (link is null)
        {
            write(target);
            return;
        }
        write(link.Inlines);
        if (!string.IsNullOrEmpty(title)) ToolTipService.SetToolTip(link, title);
        owner.Components.Link?.Invoke(link);
        target.Add(link);
    }

    /// <summary>A link that works, or null.</summary>
    Hyperlink? Open(string address)
    {
        var link = new Hyperlink();
        if (address.StartsWith('#') && Uri.UnescapeDataString(address[1..]) is var id && owner.HasHeading(id)) link.Click += (_, _) => owner.ShowHeading(id);
        else if (owner.OpenLink is { } open) link.Click += (_, _) => open(address);
        else if (MarkdownUrl.Absolute(address, owner.LinkProtocols) is { } absolute) link.NavigateUri = absolute;
        else return null;
        return link;
    }

    string? Address(LinkInline image)
    {
        if (!owner.Features.HasFlag(CfMarkdownFeatures.Images)) return null;
        var address = owner.TransformImageUrl is { } transform ? transform(image.Url ?? "") : image.Url;
        if (address is null || !MarkdownUrl.IsAllowed(address, owner.ImageProtocols)) return null;
        return owner.Components.Image is not null || MarkdownUrl.Absolute(address, owner.ImageProtocols) is not null ? address : null;
    }

    UIElement Image(LinkInline image, string address)
    {
        var name = MarkdownText.TextOf(image);
        if (owner.Components.Image is { } make) return make(new(address, name, image.Title));
        var absolute = MarkdownUrl.Absolute(address, owner.ImageProtocols)!;
        var isVector = absolute.AbsolutePath.EndsWith(".svg", StringComparison.OrdinalIgnoreCase);
        var element = new Image { Source = isVector ? new SvgImageSource(absolute) : new BitmapImage(absolute), Stretch = Stretch.Uniform };
        // An image can become smaller than its file, but not larger.
        element.ImageOpened += (sender, _) =>
        {
            if (((Image)sender).Source is BitmapImage { PixelWidth: > 0 } bitmap) ((Image)sender).MaxWidth = bitmap.PixelWidth;
        };
        if (name.Length > 0) AutomationProperties.SetName(element, name);
        else AutomationProperties.SetAccessibilityView(element, AccessibilityView.Raw);
        if (!string.IsNullOrEmpty(image.Title)) ToolTipService.SetToolTip(element, image.Title);
        return new Grid { Children = { element }, HorizontalAlignment = HorizontalAlignment.Left }.SetResource(Grid.CornerRadiusProperty, "CfRadiusMd");
    }

    /// <summary>The images of a paragraph without text. In a text, an image stands on the line of the letters.</summary>
    CfInline? Images(ContainerInline inline)
    {
        var parts = inline.Where(part => part is not LineBreakInline && part is not LiteralInline { Content.IsEmpty: true }).ToArray();
        if (parts.Length == 0 || parts.Any(part => part is not LinkInline { IsImage: true })) return null;
        var addresses = parts.Cast<LinkInline>().Select(Address).ToArray();
        if (addresses.Any(address => address is null)) return null;
        var images = new CfInline { Gap = CfGap.Xs };
        foreach (var (image, address) in parts.Cast<LinkInline>().Zip(addresses)) images.Children.Add(Image(image, address!));
        return images;
    }

    void Footnote(InlineCollection target, FootnoteLink note, bool isInLink)
    {
        var number = note.Footnote.Order;
        if (note.IsBackLink)
        {
            var back = Jump($"{owner.Labels.FootnoteBack} {number}", "↩\uFE0E", () => Focus(references, note.Index));
            back.FontFamily = new("Segoe UI Symbol");
            returns.TryAdd(number, back);
            target.Add(new Run { Text = " " });
            target.Add(back);
            return;
        }
        var digits = string.Concat(number.ToString(CultureInfo.InvariantCulture).Select(digit => "⁰¹²³⁴⁵⁶⁷⁸⁹"[digit - '0']));
        if (isInLink)
        {
            target.Add(new Run { Text = digits });
            return;
        }
        var link = Jump($"{owner.Labels.Footnote} {number}", digits, () =>
        {
            if (notes.TryGetValue(number, out var item)) item.StartBringIntoView();
            Focus(returns, number);
        });
        references[note.Index] = link;
        target.Add(link);
    }

    static void Focus(Dictionary<int, Hyperlink> links, int key)
    {
        if (links.TryGetValue(key, out var link)) link.Focus(FocusState.Programmatic);
    }

    static Hyperlink Jump(string name, string text, Action open)
    {
        var link = new Hyperlink { UnderlineStyle = UnderlineStyle.None, Inlines = { new Run { Text = text } } };
        AutomationProperties.SetName(link, name);
        link.Click += (_, _) => open();
        return link;
    }
}
