using Markdig.Syntax;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Block = Markdig.Syntax.Block;

namespace Cofob.DesignSystem;

/// <summary>
/// A Markdown text with the components of the design system. It can come from a person who is not trusted: HTML is never rendered,
/// and only links and images with an allowed protocol work. If the source gets longer, the finished blocks stay the same elements.
/// </summary>
public sealed partial class CfMarkdown : Grid
{
    static DependencyProperty Register(string name, Type type, object value) =>
        DependencyProperty.Register(name, type, typeof(CfMarkdown), new(value, (target, _) => ((CfMarkdown)target).Invalidate(true)));

    /// <summary>The Markdown text.</summary>
    public static readonly DependencyProperty SourceProperty = DependencyProperty.Register(
        nameof(Source), typeof(string), typeof(CfMarkdown), new("", (target, _) => ((CfMarkdown)target).Invalidate(false)));

    /// <summary>The largest width.</summary>
    public static readonly DependencyProperty SizeProperty = Register(nameof(Size), typeof(CfProseSize), CfProseSize.Narrow);

    /// <summary>Reads only the syntax inside a line, for a title or a short message.</summary>
    public static readonly DependencyProperty IsInlineProperty = Register(nameof(IsInline), typeof(bool), false);

    /// <summary>A number to add to the level of each heading. Level 6 is the limit.</summary>
    public static readonly DependencyProperty HeadingOffsetProperty = Register(nameof(HeadingOffset), typeof(int), 0);

    /// <summary>A new line in the source is a new line in the text.</summary>
    public static readonly DependencyProperty HasLineBreaksProperty = Register(nameof(HasLineBreaks), typeof(bool), false);

    /// <summary>The parts of the syntax that are on.</summary>
    public static readonly DependencyProperty FeaturesProperty = Register(nameof(Features), typeof(CfMarkdownFeatures), CfMarkdownFeatures.All);

    /// <summary>What happens with HTML in the text.</summary>
    public static readonly DependencyProperty HtmlProperty = Register(nameof(Html), typeof(CfMarkdownHtml), CfMarkdownHtml.Escape);

    /// <summary>The code blocks have a copy button.</summary>
    public static readonly DependencyProperty IsCopyableProperty = Register(nameof(IsCopyable), typeof(bool), true);

    /// <summary>The code blocks show their language.</summary>
    public static readonly DependencyProperty ShowLanguageProperty = Register(nameof(ShowLanguage), typeof(bool), true);

    /// <summary>A block of the text and its element. Heading elements are in the order of the headings in the block.</summary>
    sealed record Rendered(Block Block, string Key, UIElement? Element, IReadOnlyList<FrameworkElement?> Headings);

    List<Rendered> blocks = [];
    IReadOnlyList<CfMarkdownHeading> headings = Array.Empty<CfMarkdownHeading>();
    CfProse? prose;
    UIElement? footnotes;
    bool isInvalid, isChanged = true, isWaiting;

    /// <summary>Creates the text.</summary>
    public CfMarkdown()
    {
        Loading += (_, _) => Render();
        // A property can change between the two events.
        Loaded += (_, _) => Render();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Source { get => (string)GetValue(SourceProperty); set => SetValue(SourceProperty, value ?? ""); }
    public CfProseSize Size { get => (CfProseSize)GetValue(SizeProperty); set => SetValue(SizeProperty, value); }
    public bool IsInline { get => (bool)GetValue(IsInlineProperty); set => SetValue(IsInlineProperty, value); }
    public int HeadingOffset { get => (int)GetValue(HeadingOffsetProperty); set => SetValue(HeadingOffsetProperty, value); }
    public bool HasLineBreaks { get => (bool)GetValue(HasLineBreaksProperty); set => SetValue(HasLineBreaksProperty, value); }
    public CfMarkdownFeatures Features { get => (CfMarkdownFeatures)GetValue(FeaturesProperty); set => SetValue(FeaturesProperty, value); }
    public CfMarkdownHtml Html { get => (CfMarkdownHtml)GetValue(HtmlProperty); set => SetValue(HtmlProperty, value); }
    public bool IsCopyable { get => (bool)GetValue(IsCopyableProperty); set => SetValue(IsCopyableProperty, value); }
    public bool ShowLanguage { get => (bool)GetValue(ShowLanguageProperty); set => SetValue(ShowLanguageProperty, value); }
#pragma warning restore CS1591

    /// <summary>The texts that the control adds.</summary>
    public CfMarkdownLabels Labels { get; set => Change(ref field, value); } = new();

    /// <summary>Gives the code its colors. Without it the code has one color.</summary>
    public CfCodeHighlighter? Highlighter { get; set => Change(ref field, value); }

    /// <summary>Own content for some elements.</summary>
    public CfMarkdownComponents Components { get; set => Change(ref field, value); } = new();

    /// <summary>The protocols of links: http, https, mailto, and tel. A link with another protocol is only text.</summary>
    public IReadOnlyList<string> LinkProtocols { get; set => Change(ref field, value); } = MarkdownUrl.LinkProtocols;

    /// <summary>The protocols of images: http and https. The alternative text replaces an image with another protocol.</summary>
    public IReadOnlyList<string> ImageProtocols { get; set => Change(ref field, value); } = MarkdownUrl.ImageProtocols;

    /// <summary>Changes the address of a link before the check of the protocol. Null removes the link.</summary>
    public Func<string, string?>? TransformLinkUrl { get; set => Change(ref field, value); }

    /// <summary>Changes the address of an image before the check of the protocol. Null removes the image.</summary>
    public Func<string, string?>? TransformImageUrl { get; set => Change(ref field, value); }

    /// <summary>
    /// Opens a link. Without it, Windows opens a link with a protocol, and a relative link is only text. A link to a heading of the
    /// text always shows the heading.
    /// </summary>
    public Action<string>? OpenLink { get; set => Change(ref field, value); }

    /// <summary>The headings, for a <see cref="CfTableOfContents"/>.</summary>
    public IReadOnlyList<CfMarkdownHeading> Headings
    {
        get
        {
            Render();
            return headings;
        }
    }

    /// <summary>The headings are different after a change of the source.</summary>
    public event EventHandler? HeadingsChanged;

    /// <summary>Moves a heading into view.</summary>
    /// <returns>There is a heading with this ID.</returns>
    public bool ShowHeading(string id)
    {
        if (Headings.FirstOrDefault(heading => heading.Id == id) is not { } heading) return false;
        heading.Target.StartBringIntoView(new() { VerticalAlignmentRatio = 0, AnimationDesired = new Windows.UI.ViewManagement.UISettings().AnimationsEnabled });
        return true;
    }

    internal bool HasHeading(string id) => text?.Headings.Values.Any(heading => heading.Id == id) == true;

    void Change<T>(ref T field, T value)
    {
        field = value;
        Invalidate(true);
    }

    void Invalidate(bool all)
    {
        isInvalid |= all;
        isChanged = true;
        if (!IsLoaded || isWaiting) return;
        // Several properties can change at the same time.
        isWaiting = DispatcherQueue.TryEnqueue(() =>
        {
            isWaiting = false;
            Render();
        });
    }

    MarkdownText? text;

    void Render()
    {
        if (!isChanged) return;
        isChanged = false;
        text = new(Source, Features, Html, IsInline);
        var renderer = new MarkdownRenderer(this, text);
        if (IsInline || prose is null || isInvalid)
        {
            Children.Clear();
            blocks = [];
            footnotes = null;
            prose = IsInline ? null : new CfProse { Size = Size };
            Children.Add(prose ?? (UIElement)Line(renderer));
        }
        isInvalid = false;
        if (prose is not null) Update(prose, renderer);
        var next = blocks.SelectMany(block => MarkdownRenderer.HeadingsIn(block.Block).Zip(block.Headings)).Where(pair => pair.Second is not null)
            .Select(pair => new CfMarkdownHeading(text.Headings[pair.First].Id, renderer.Level(pair.First), text.Headings[pair.First].Text, pair.Second!)).ToArray();
        if (next.SequenceEqual(headings)) return;
        headings = next;
        HeadingsChanged?.Invoke(this, EventArgs.Empty);
    }

    CfProseText Line(MarkdownRenderer renderer)
    {
        var paragraph = new Paragraph();
        foreach (var (block, _) in text!.Blocks)
        {
            if (paragraph.Inlines.Count > 0) paragraph.Inlines.Add(new Run { Text = " " });
            if (block is LeafBlock { Inline: { } inline }) renderer.Write(paragraph.Inlines, inline, isText: true);
        }
        if (text.Plain is { } plain) paragraph.Inlines.Add(new Run { Text = plain });
        return new() { Blocks = { paragraph } };
    }

    /// <summary>Replaces only the blocks between the equal ones at the start and at the end.</summary>
    void Update(CfProse prose, MarkdownRenderer renderer)
    {
        if (footnotes is not null) prose.Children.Remove(footnotes);
        var next = text!.Blocks;
        var limit = Math.Min(blocks.Count, next.Count);
        var start = 0;
        while (start < limit && IsSame(blocks[start], next[start].Key)) start++;
        var end = 0;
        while (end < limit - start && IsSame(blocks[^(end + 1)], next[^(end + 1)].Key)) end++;

        var result = new List<Rendered>(next.Count);
        for (var index = 0; index < start; index++) result.Add(blocks[index] with { Block = next[index].Block });
        var first = start;
        // A code block that gets longer keeps its element, so that its button and its scroll position stay.
        if (start < limit - end && next[start].Block is CodeBlock code && blocks[start].Element is CfCodeBlock element && Components.Code is null)
        {
            renderer.Fill(element, code);
            result.Add(blocks[start] with { Block = code, Key = next[start].Key });
            first++;
        }
        for (var index = first; index < blocks.Count - end; index++)
        {
            if (blocks[index].Element is { } old) prose.Children.Remove(old);
        }
        var place = result.Count(block => block.Element is not null);
        if (text.Plain is { } plain)
        {
            prose.Children.Clear();
            prose.Children.Add(new CfProseText { Blocks = { new Paragraph { Inlines = { new Run { Text = plain } } } } });
        }
        else if (blocks.Count == 0) prose.Children.Clear();
        for (var index = first; index < next.Count - end; index++)
        {
            var (block, key) = next[index];
            var (made, targets) = renderer.Make(block);
            if (made is not null) prose.Children.Insert(place++, made);
            result.Add(new(block, key, made, targets));
        }
        for (var index = end; index > 0; index--) result.Add(blocks[^index] with { Block = next[^index].Block });
        blocks = result;
        footnotes = renderer.Footnotes();
        if (footnotes is not null) prose.Children.Add(footnotes);
    }

    /// <summary>A block without a key depends on the blocks before it.</summary>
    static bool IsSame(Rendered block, string key) => key.Length > 0 && block.Key == key;
}
