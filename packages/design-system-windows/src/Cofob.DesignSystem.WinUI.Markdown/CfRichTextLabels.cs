namespace Cofob.DesignSystem;

/// <summary>The formats and the tools of a <see cref="CfRichTextEditor"/>.</summary>
[Flags]
public enum CfRichTextTools
{
    /// <summary>No tool.</summary>
    None = 0,

    /// <summary>The button that takes back the last change.</summary>
    Undo = 1,

    /// <summary>The button that makes the change again.</summary>
    Redo = 2,

    /// <summary>The menu with the text style of the line.</summary>
    Headings = 4,

    /// <summary>Bold text.</summary>
    Bold = 8,

    /// <summary>Italic text.</summary>
    Italic = 16,

    /// <summary>Code in a line.</summary>
    Code = 32,

    /// <summary>Links.</summary>
    Link = 64,

    /// <summary>Lists with bullets.</summary>
    BulletList = 128,

    /// <summary>Lists with numbers.</summary>
    NumberedList = 256,

    /// <summary>All of them.</summary>
    All = 511,
}

/// <summary>The texts of a <see cref="CfRichTextEditor"/>.</summary>
public sealed partial record CfRichTextLabels
{
#pragma warning disable CS1591 // The names and the values say what they are.
    public string Toolbar { get; init; } = "Formatting";
    public string Undo { get; init; } = "Undo";
    public string Redo { get; init; } = "Redo";
    public string Heading { get; init; } = "Text style";
    public string Paragraph { get; init; } = "Text";
    public Func<int, string> HeadingLevel { get; init; } = level => $"Heading {level}";
    public string Bold { get; init; } = "Bold";
    public string Italic { get; init; } = "Italic";
    public string Code { get; init; } = "Code";
    public string Link { get; init; } = "Link";
    public string BulletList { get; init; } = "Bulleted list";
    public string NumberedList { get; init; } = "Numbered list";
    public string Url { get; init; } = "URL";
    public string Apply { get; init; } = "Apply";
    public string Remove { get; init; } = "Remove";
    public string Open { get; init; } = "Open";
    public string InvalidUrl { get; init; } = "Enter a valid URL.";
    public string CharactersLeft { get; init; } = "Characters left";
#pragma warning restore CS1591
}
