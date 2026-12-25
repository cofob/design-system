using System.Text.RegularExpressions;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>The marks of Markdown and the words of a text field.</summary>
static partial class CfTextMarks
{
    /// <summary>A TextBox has \r between its lines.</summary>
    public static string Lines(string text) => text.Replace("\r\n", "\n").Replace('\r', '\n');

    /// <summary>The mark for a key with Ctrl.</summary>
    public static string? Find(VirtualKey key, bool isShift) => (key, isShift) switch
    {
        (VirtualKey.B, false) => "**",
        (VirtualKey.I, false) => "*",
        (VirtualKey.X, true) => "~~",
        (VirtualKey.M, true) => "`",
        _ => null,
    };

    /// <summary>
    /// The change that adds a mark such as ** on both sides of a selection, or removes it: the text for a part of the value. The
    /// new selection is the new text without the inset at both ends.
    /// </summary>
    public static (int Start, int Length, string Text, int Inset) Toggle(string value, int start, int length, string mark)
    {
        var end = start + length;
        // A mark next to a space has no effect in Markdown.
        while (start < end && char.IsWhiteSpace(value[start])) start++;
        while (end > start && char.IsWhiteSpace(value[end - 1])) end--;
        var text = value[start..end];
        if (Has(Count(start - 1, -1)) && Has(Count(end, 1))) return (start - mark.Length, text.Length + 2 * mark.Length, text, 0);
        return (start, text.Length, mark + text + mark, mark.Length);

        // The number of the same symbols without a gap, so that * does not remove a part of **.
        int Count(int from, int step)
        {
            var count = 0;
            for (var index = from; index >= 0 && index < value.Length && value[index] == mark[0]; index += step) count++;
            return count;
        }

        bool Has(int count) => mark[0] == '*' ? count == 3 || count == mark.Length : count >= mark.Length;
    }

    /// <summary>The word at the end of a text, if it starts with one of the signs.</summary>
    public static (string Sign, string Query, int Start)? FindWord(string text, IEnumerable<string> signs)
    {
        var word = LastWord().Match(text).Value;
        var sign = signs.FirstOrDefault(sign => sign.Length > 0 && word.StartsWith(sign, StringComparison.Ordinal));
        return sign is null ? null : (sign, word[sign.Length..], text.Length - word.Length);
    }

    [GeneratedRegex(@"\S*\z")]
    private static partial Regex LastWord();
}
