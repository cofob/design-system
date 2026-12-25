using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.DesignSystem;

/// <summary>Parts of the syntax that an application can turn off.</summary>
[Flags]
public enum CfMarkdownFeatures
{
    /// <summary>Only the syntax of CommonMark, without images.</summary>
    None = 0,

    /// <summary>Tables.</summary>
    Tables = 1,

    /// <summary>List items with a check mark.</summary>
    TaskLists = 2,

    /// <summary>Text with a line through it.</summary>
    Strikethrough = 4,

    /// <summary>Links from addresses in the text. An address in angle brackets is always a link.</summary>
    Autolinks = 8,

    /// <summary>Footnotes.</summary>
    Footnotes = 16,

    /// <summary>Images. Without them, the alternative text replaces the image.</summary>
    Images = 32,

    /// <summary>Everything.</summary>
    All = Tables | TaskLists | Strikethrough | Autolinks | Footnotes | Images,
}

/// <summary>What happens with HTML in the text. It is never rendered.</summary>
public enum CfMarkdownHtml
{
    /// <summary>The HTML is visible as text.</summary>
    Escape,

    /// <summary>The tags are not visible, and a block of HTML also loses its text.</summary>
    Omit,
}

/// <summary>The texts that <see cref="CfMarkdown"/> adds.</summary>
public sealed record CfMarkdownLabels
{
    /// <summary>The copy button of a code block.</summary>
    public string Copy { get; init; } = "Copy";

    /// <summary>The copy button after a copy.</summary>
    public string Copied { get; init; } = "Copied";

    /// <summary>The copy button after an error.</summary>
    public string CopyError { get; init; } = "Try again";

    /// <summary>The name of a code block. The language comes before it.</summary>
    public string Code { get; init; } = "Code";

    /// <summary>The name of the scroll area of a table.</summary>
    public string Table { get; init; } = "Table";

    /// <summary>A task that is done.</summary>
    public string TaskDone { get; init; } = "Completed";

    /// <summary>A task that is not done.</summary>
    public string TaskOpen { get; init; } = "Not completed";

    /// <summary>The name of the list of footnotes.</summary>
    public string Footnotes { get; init; } = "Footnotes";

    /// <summary>The name of a link to a footnote. The number follows it.</summary>
    public string Footnote { get; init; } = "Footnote";

    /// <summary>The name of the link back to the text. The number follows it.</summary>
    public string FootnoteBack { get; init; } = "Back to reference";
}

/// <summary>An image in Markdown.</summary>
/// <param name="Url">The address. Its protocol is allowed.</param>
/// <param name="Text">The alternative text.</param>
/// <param name="Title">The title.</param>
public sealed record CfMarkdownImage(string Url, string Text, string? Title);

/// <summary>A code block in Markdown.</summary>
/// <param name="Code">The code.</param>
/// <param name="Language">The language.</param>
/// <param name="Meta">The text after the language.</param>
public sealed record CfMarkdownCode(string Code, string? Language, string? Meta);

/// <summary>Own content for some elements.</summary>
public sealed record CfMarkdownComponents
{
    /// <summary>Makes a quotation from its elements.</summary>
    public Func<IReadOnlyList<UIElement>, UIElement>? Quote { get; init; }

    /// <summary>Makes a code block.</summary>
    public Func<CfMarkdownCode, UIElement>? Code { get; init; }

    /// <summary>Makes an image. Without it, WinUI loads the image from its address.</summary>
    public Func<CfMarkdownImage, UIElement>? Image { get; init; }

    /// <summary>Changes the look of a link.</summary>
    public Action<Hyperlink>? Link { get; init; }
}

/// <summary>A heading of a Markdown text, for a table of contents.</summary>
/// <param name="Id">The text of a link to the heading, without the number sign.</param>
/// <param name="Level">The level from 1 to 6.</param>
/// <param name="Text">The text.</param>
/// <param name="Target">The element of the heading, for <see cref="CfTableOfContentsItem.Target"/>.</param>
public sealed record CfMarkdownHeading(string Id, int Level, string Text, FrameworkElement Target);
