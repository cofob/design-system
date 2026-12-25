using System.Globalization;
using System.Text;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;
using Windows.UI.Text;

namespace Cofob.DesignSystem;

/// <summary>The style of a text in a terminal. A color is an index from 0 to 255, or a full color.</summary>
record struct CfTerminalStyle(
    object? Foreground, object? Background, bool Bold, bool Dim, bool Italic, bool Underline, bool Inverse, bool Concealed, bool Strikethrough);

/// <summary>A part of the output of a terminal with one style.</summary>
readonly record struct CfTerminalToken(string Text, CfTerminalStyle Style, string? Link);

/// <summary>
/// Reads the output of a program with its ANSI colors and links. Codes that move the cursor or clear the screen have no
/// effect, because the text does not change.
/// </summary>
static class CfTerminalText
{
    const char escape = '\u001b', bell = '\u0007', terminator = '\u009c';

    public static List<CfTerminalToken> Read(string source)
    {
        List<CfTerminalToken> tokens = [];
        var style = default(CfTerminalStyle);
        string? link = null;
        // A search that found no end is not done again for the same part of the text.
        int noBell = 0, noTerminator = 0;
        for (var index = 0; index < source.Length;)
        {
            var control = index;
            while (control < source.Length && !(source[control] is escape or '\u009b' or '\u009d' or '\u0090' or '\u0098' or '\u009e' or '\u009f')) control++;
            Add(source[index..control]);
            if (control == source.Length) break;
            var (mark, next) = (source[control], control + 1 < source.Length ? source[control + 1] : '\0');
            if (mark == '\u009b' || mark == escape && next == '[')
            {
                var start = control + (mark == escape ? 2 : 1);
                (index, var isComplete) = Sequence(start, 0x40);
                if (isComplete && source[index - 1] == 'm') Apply(source[start..(index - 1)], ref style);
            }
            else if (mark == '\u009d' || mark == escape && next == ']')
            {
                var start = control + (mark == escape ? 2 : 1);
                if (End(start, true) is not var (content, end))
                {
                    index = start;
                    continue;
                }
                var text = source[start..content];
                if (text.StartsWith("8;", StringComparison.Ordinal) && text.IndexOf(';', 2) is var part and >= 0) link = SafeLink(text[(part + 1)..]);
                index = end;
            }
            else if (mark != escape || next is 'P' or '^' or '_' or 'X')
            {
                var start = control + (mark == escape ? 2 : 1);
                index = End(start, false)?.End ?? start;
            }
            else
            {
                index = Sequence(control + 1, 0x30).End;
            }
        }
        return tokens;

        void Add(string text)
        {
            var clean = new StringBuilder(text.Length);
            foreach (var letter in text)
            {
                if (letter is '\t' or '\n' || letter >= ' ' && letter is < '\u007f' or > '\u009f') clean.Append(letter);
            }
            if (clean.Length == 0) return;
            if (tokens.Count > 0 && tokens[^1].Style == style && tokens[^1].Link == link)
            {
                tokens[^1] = tokens[^1] with { Text = tokens[^1].Text + clean };
            }
            else
            {
                tokens.Add(new(clean.ToString(), style, link));
            }
        }

        (int End, bool IsComplete) Sequence(int index, int final)
        {
            for (; index < source.Length; index++)
            {
                if (source[index] >= final && source[index] <= 0x7e) return (index + 1, true);
                if (source[index] is < ' ' or > '?') break;
            }
            return (index, false);
        }

        (int Content, int End)? End(int start, bool allowsBell)
        {
            if (start < (allowsBell ? noBell : noTerminator)) return null;
            var index = start;
            for (; index < source.Length; index++)
            {
                if (allowsBell && source[index] == bell || source[index] == terminator) return (index, index + 1);
                if (source[index] != escape) continue;
                if (index + 1 < source.Length && source[index + 1] == '\\') return (index, index + 2);
                // Another code stops the text, so a missing end does not hide the output after it.
                break;
            }
            if (allowsBell) noBell = index;
            else noTerminator = index;
            return null;
        }
    }

    static string? SafeLink(string link) =>
        link.All(letter => letter > ' ' && letter != '\u007f') && Uri.TryCreate(link, UriKind.Absolute, out var uri)
        && uri.Scheme is "http" or "https" or "mailto" ? link : null;

    static void Apply(string parameters, ref CfTerminalStyle style)
    {
        if (parameters.Any(letter => !(char.IsAsciiDigit(letter) || letter is ':' or ';'))) return;
        var groups = parameters.Split(';');
        for (var index = 0; index < groups.Length; index++)
        {
            var parts = groups[index].Split(':');
            var code = Number(parts[0]) ?? 0;
            if (code is 38 or 48 or 58)
            {
                object? color = null;
                if (parts.Length > 1)
                {
                    color = Number(parts[1]) switch { 5 when parts.Length > 2 => Index(parts[2]), 2 when parts.Length > 4 => Full(parts[^3..]), _ => null };
                }
                else if (index + 1 < groups.Length)
                {
                    var rest = groups[(index + 1)..];
                    var (value, used) = Number(rest[0]) switch
                    {
                        5 => (rest.Length > 1 ? Index(rest[1]) : null, 2),
                        2 => (rest.Length > 3 ? Full(rest[1..4]) : null, 4),
                        _ => (null, 0),
                    };
                    color = value;
                    index += used;
                }
                if (color is null) continue;
                if (code == 38) style.Foreground = color;
                if (code == 48) style.Background = color;
                continue;
            }
            switch (code)
            {
                case 0: style = default; break;
                case 1: style.Bold = true; break;
                case 2: style.Dim = true; break;
                case 3: style.Italic = true; break;
                case 4: style.Underline = parts.Length < 2 || parts[1] != "0"; break;
                case 7: style.Inverse = true; break;
                case 8: style.Concealed = true; break;
                case 9: style.Strikethrough = true; break;
                case 21: style.Underline = true; break;
                case 22: style.Bold = style.Dim = false; break;
                case 23: style.Italic = false; break;
                case 24: style.Underline = false; break;
                case 27: style.Inverse = false; break;
                case 28: style.Concealed = false; break;
                case 29: style.Strikethrough = false; break;
                case >= 30 and <= 37: style.Foreground = code - 30; break;
                case 39: style.Foreground = null; break;
                case >= 40 and <= 47: style.Background = code - 40; break;
                case 49: style.Background = null; break;
                case >= 90 and <= 97: style.Foreground = code - 82; break;
                case >= 100 and <= 107: style.Background = code - 92; break;
            }
        }

        static int? Number(string text) => int.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out var number) ? number : null;
        static object? Index(string text) => Number(text) is { } index and <= 255 ? index : null;
        static object? Full(string[] parts) => parts.Select(Number).ToArray() is [{ } red and <= 255, { } green and <= 255, { } blue and <= 255]
            ? Windows.UI.Color.FromArgb(255, (byte)red, (byte)green, (byte)blue) : null;
    }

    /// <summary>Writes the output into a text. The backgrounds are highlighters of the block.</summary>
    public static void Show(RichTextBlock block, FrameworkElement owner, string output)
    {
        var paragraph = new Paragraph();
        block.Blocks.Clear();
        block.TextHighlighters.Clear();
        var position = 0;
        foreach (var token in Read(output))
        {
            var target = paragraph.Inlines;
            if (token.Link is { } address && !token.Style.Concealed)
            {
                var link = new Hyperlink { NavigateUri = new(address), Foreground = Find("TextMuted") };
                paragraph.Inlines.Add(link);
                position++;
                target = link.Inlines;
            }
            var lines = token.Text.Split('\n');
            for (var index = 0; index < lines.Length; index++)
            {
                if (index > 0)
                {
                    target.Add(new LineBreak());
                    position++;
                }
                if (lines[index].Length > 0) target.Add(Run(lines[index], token.Style));
            }
            if (target != paragraph.Inlines) position++;
        }
        block.Blocks.Add(paragraph);

        Run Run(string text, CfTerminalStyle style)
        {
            var run = new Run { Text = style.Concealed ? new(' ', text.Length) : text };
            var (front, back) = (Paint(style.Foreground, "Foreground"), Paint(style.Background, "Background"));
            if (style.Inverse) (front, back) = (back ?? Find("Canvas"), front ?? Find("TextMuted"));
            // The colors of a program can be unreadable on the background of a contrast theme.
            if (!CfResources.IsHighContrast)
            {
                if (front is not null) run.Foreground = front;
                if (back is not null) block.TextHighlighters.Add(new() { Background = back, Foreground = front ?? Find("TextMuted"), Ranges = { new(position, text.Length) } });
                if (style.Dim && run.Foreground is SolidColorBrush own) run.Foreground = new SolidColorBrush(own.Color) { Opacity = 0.82 };
            }
            if (style.Bold) run.FontWeight = FontWeights.Bold;
            if (style.Italic) run.FontStyle = FontStyle.Italic;
            var lines = (style.Underline ? TextDecorations.Underline : 0) | (style.Strikethrough ? TextDecorations.Strikethrough : 0);
            // The value None would remove the line of a link.
            if (lines != 0) run.TextDecorations = lines;
            position += text.Length;
            return run;
        }

        Brush Find(string name) => (Brush)CfResources.Find(owner, $"Cf{name}Brush");

        Brush? Paint(object? color, string usage) => color switch
        {
            Windows.UI.Color own => new SolidColorBrush(own),
            int index and < 16 => Find($"Terminal{usage}{index}"),
            int index => new SolidColorBrush(Indexed(index)),
            _ => null,
        };
    }

    static Windows.UI.Color Indexed(int index)
    {
        if (index >= 232)
        {
            var level = (byte)(8 + (index - 232) * 10);
            return Windows.UI.Color.FromArgb(255, level, level, level);
        }
        var cube = index - 16;
        return Windows.UI.Color.FromArgb(255, Level(cube / 36), Level(cube % 36 / 6), Level(cube % 6));

        static byte Level(int step) => (byte)(step == 0 ? 0 : 55 + step * 40);
    }
}
