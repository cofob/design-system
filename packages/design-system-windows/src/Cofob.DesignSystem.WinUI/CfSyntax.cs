using System.Text.RegularExpressions;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;
using Windows.UI.Text;

namespace Cofob.DesignSystem;

/// <summary>What a part of a code is. It selects the color.</summary>
public enum CfCodeTokenKind
{
    /// <summary>Without a color.</summary>
    Plain,

    /// <summary>A word of the language.</summary>
    Keyword,

    /// <summary>The name of a function.</summary>
    Function,

    /// <summary>A program in a shell.</summary>
    Command,

    /// <summary>An option of a program.</summary>
    Option,

    /// <summary>A string.</summary>
    String,

    /// <summary>A variable.</summary>
    Variable,

    /// <summary>A constant.</summary>
    Constant,

    /// <summary>A number.</summary>
    Number,

    /// <summary>An operator.</summary>
    Operator,

    /// <summary>A comment.</summary>
    Comment,
}

/// <summary>A part of a code with one color.</summary>
/// <param name="Value">The text.</param>
/// <param name="Kind">The kind.</param>
public readonly record struct CfCodeToken(string Value, CfCodeTokenKind Kind = CfCodeTokenKind.Plain);

/// <summary>Splits a code into tokens. All tokens together are the same text. Without a result, the code has no colors.</summary>
public delegate IReadOnlyList<CfCodeToken>? CfCodeHighlighter(string code, string? language);

/// <summary>The colors of code. The library knows only commands of Bash. For other languages, the application gives a highlighter.</summary>
public static partial class CfSyntax
{
    static readonly string[] operators =
        ["2>>", "2>&", "&>>", "<<<", "&&", "||", ";;", ">>", ">&", "<<", "<&", "&>", "2>", "|", ";", ">", "<", "&", "(", ")"];

    static readonly HashSet<string> commandOperators = ["&&", "||", "|", ";", ";;", "&", "("];
    static readonly HashSet<string> commandPrefixes = ["command", "env", "exec", "sudo", "time", "xargs"];

    [GeneratedRegex(@"\G\\\r?\n")]
    private static partial Regex LineEnd { get; }

    [GeneratedRegex(@"\G(?:[A-Za-z_][A-Za-z0-9_]*|[0-9]+|[?#@*!$-])")]
    private static partial Regex VariableName { get; }

    [GeneratedRegex("^[A-Za-z_][A-Za-z0-9_]*=")]
    private static partial Regex Assignment { get; }

    [GeneratedRegex(@"^\d+(?:\.\d+)?$")]
    private static partial Regex Number { get; }

    /// <summary>Splits a command of Bash into tokens.</summary>
    public static IReadOnlyList<CfCodeToken> TokenizeBash(string source)
    {
        List<CfCodeToken> tokens = [];
        var expectsCommand = true;
        for (var index = 0; index < source.Length;)
        {
            var (start, letter) = (index, source[index]);
            if (char.IsWhiteSpace(letter))
            {
                while (index < source.Length && char.IsWhiteSpace(source[index])) index++;
                if (source.AsSpan(start, index - start).Contains('\n')) expectsCommand = true;
                Add(CfCodeTokenKind.Plain);
            }
            else if (LineEnd.Match(source, index) is { Success: true } line)
            {
                index += line.Length;
                Add(CfCodeTokenKind.Plain);
            }
            else if (letter == '#' && (index == 0 || char.IsWhiteSpace(source[index - 1]) || ";|&()".Contains(source[index - 1])))
            {
                index = source.IndexOf('\n', index) is var end and >= 0 ? end : source.Length;
                Add(CfCodeTokenKind.Comment);
            }
            else if (letter is '"' or '\'')
            {
                index = QuoteEnd(index);
                if (!ContinuesAssignment()) expectsCommand = false;
                Add(CfCodeTokenKind.String);
            }
            else if (letter == '$')
            {
                index = VariableEnd(index);
                if (!ContinuesAssignment()) expectsCommand = false;
                Add(CfCodeTokenKind.Variable);
            }
            else if (operators.FirstOrDefault(name => string.CompareOrdinal(source, index, name, 0, name.Length) == 0) is { } found)
            {
                index += found.Length;
                if (commandOperators.Contains(found)) expectsCommand = true;
                Add(CfCodeTokenKind.Operator);
            }
            else
            {
                index = WordEnd(index);
                AddWord(source[start..index]);
            }

            void Add(CfCodeTokenKind kind)
            {
                var value = source[start..index];
                if (tokens.Count > 0 && tokens[^1].Kind == kind) tokens[^1] = new(tokens[^1].Value + value, kind);
                else tokens.Add(new(value, kind));
            }

            void AddWord(string word)
            {
                if (Assignment.IsMatch(word)) Add(CfCodeTokenKind.Variable);
                else if (word[0] == '-') Add(CfCodeTokenKind.Option);
                else if (expectsCommand)
                {
                    Add(CfCodeTokenKind.Command);
                    expectsCommand = commandPrefixes.Contains(word);
                }
                else Add(Number.IsMatch(word) ? CfCodeTokenKind.Number : CfCodeTokenKind.Plain);
            }
        }
        return tokens;

        bool ContinuesAssignment() => tokens.Count > 0 && tokens[^1].Kind == CfCodeTokenKind.Variable && Assignment.IsMatch(tokens[^1].Value);

        int QuoteEnd(int start)
        {
            for (var index = start + 1; index < source.Length; index++)
            {
                if (source[index] == '\\' && source[start] == '"') index++;
                else if (source[index] == source[start]) return index + 1;
            }
            return source.Length;
        }

        int VariableEnd(int start)
        {
            var open = start + 1 < source.Length ? source[start + 1] : ' ';
            if (open is not ('{' or '(')) return start + 1 + VariableName.Match(source, start + 1).Length;
            var (close, depth, index) = (open == '{' ? '}' : ')', 1, start + 2);
            for (; index < source.Length && depth > 0; index++) depth += source[index] == open ? 1 : source[index] == close ? -1 : 0;
            return index;
        }

        int WordEnd(int index)
        {
            while (index < source.Length && !char.IsWhiteSpace(source[index]) && !"\"'$;|&()<>".Contains(source[index]))
            {
                if (source[index] != '\\') index++;
                else if (LineEnd.IsMatch(source, index)) break;
                else index = Math.Min(index + 2, source.Length);
            }
            return index;
        }
    }

    /// <summary>The numbers in "1,4-6". A wrong part is ignored.</summary>
    internal static IReadOnlySet<int> Lines(string ranges)
    {
        // No code block has more lines, and a wrong range must not fill the memory.
        const int limit = 10_000;
        HashSet<int> lines = [];
        foreach (var range in ranges.Split(',', StringSplitOptions.TrimEntries))
        {
            var ends = range.Split('-', StringSplitOptions.TrimEntries);
            if (!int.TryParse(ends[0], out var first) || !int.TryParse(ends[^1], out var last)) continue;
            for (var line = Math.Max(1, first); line <= Math.Min(last, limit); line++) lines.Add(line);
        }
        return lines;
    }

    /// <summary>Writes a code with its colors.</summary>
    internal static void Show(InlineCollection inlines, FrameworkElement owner, string code, IReadOnlyList<CfCodeToken>? tokens)
    {
        inlines.Clear();
        if (tokens is null || string.Concat(tokens.Select(token => token.Value)) != code) tokens = new CfCodeToken[] { new(code) };
        foreach (var (value, kind) in tokens)
        {
            var lines = value.ReplaceLineEndings("\n").Split('\n');
            for (var index = 0; index < lines.Length; index++)
            {
                if (index > 0) inlines.Add(new LineBreak());
                if (lines[index].Length > 0) inlines.Add(Run(lines[index], kind));
            }
        }

        Run Run(string text, CfCodeTokenKind kind)
        {
            var run = new Run { Text = text };
            var color = kind switch
            {
                CfCodeTokenKind.Keyword or CfCodeTokenKind.Operator => CfColor.SyntaxKeyword,
                CfCodeTokenKind.Function or CfCodeTokenKind.Command => CfColor.SyntaxFunction,
                CfCodeTokenKind.Option or CfCodeTokenKind.Number or CfCodeTokenKind.Constant => CfColor.SyntaxConstant,
                CfCodeTokenKind.String => CfColor.SyntaxString,
                CfCodeTokenKind.Variable => CfColor.SyntaxVariable,
                CfCodeTokenKind.Comment => CfColor.SyntaxComment,
                _ => (CfColor?)null,
            };
            if (color is { } own) run.Foreground = (Brush)CfResources.Find(owner, $"Cf{own}Brush");
            if (kind is CfCodeTokenKind.Operator or CfCodeTokenKind.Command) run.FontWeight = FontWeights.SemiBold;
            if (kind == CfCodeTokenKind.Comment) run.FontStyle = FontStyle.Italic;
            return run;
        }
    }
}
