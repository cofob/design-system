namespace Cofob.Messenger;

public sealed record Emoji(string Id, string Label, string Keywords);

public sealed record EmojiGroup(string Label, IReadOnlyList<Emoji> Items);

/// <summary>The emoji of the picker. Each line of emoji.txt has an emoji, its name, and other words for the search.</summary>
public static class EmojiList
{
    /// <summary>The emoji in the menu of a message.</summary>
    public static IReadOnlyList<string> Quick { get; } = ["👍", "❤️", "😂", "🎉", "😮", "🙏"];

    public static IReadOnlyList<EmojiGroup> Groups { get; } =
    [
        .. Resources.Text("emoji.txt").Split("# ", StringSplitOptions.RemoveEmptyEntries).Select(group =>
        {
            var lines = group.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            return new EmojiGroup(lines[0], [.. lines.Skip(1).Select(Parse)]);
        }),
    ];

    public static IEnumerable<Emoji> All => Groups.SelectMany(group => group.Items);

    public static string Label(string id) => All.FirstOrDefault(emoji => emoji.Id == id)?.Label ?? id;

    public static IEnumerable<Emoji> Find(string text) =>
        All.Where(emoji => $"{emoji.Label} {emoji.Keywords}".Contains(text, StringComparison.OrdinalIgnoreCase));

    static Emoji Parse(string line)
    {
        var space = line.IndexOf(' ');
        var words = line[(space + 1)..].Split('|');
        return new(line[..space], char.ToUpperInvariant(words[0][0]) + words[0][1..], words.ElementAtOrDefault(1) ?? "");
    }
}
