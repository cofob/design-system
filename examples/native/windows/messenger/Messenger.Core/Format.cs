using System.Globalization;
using System.Text.RegularExpressions;

namespace Cofob.Messenger;

/// <summary>Texts for times, numbers, and messages.</summary>
public static partial class Format
{
    static readonly CultureInfo culture = CultureInfo.GetCultureInfo("en-GB");

    /// <summary>Time today, the day of this week, or the date.</summary>
    public static string Time(DateTimeOffset time, DateTimeOffset now)
    {
        var days = (now.LocalDateTime.Date - time.LocalDateTime.Date).Days;
        return time.LocalDateTime.ToString(days <= 0 ? "HH:mm" : days < 7 ? "ddd" : "d MMM", culture);
    }

    /// <summary>The line between the days in a conversation. Null keeps the date.</summary>
    public static string? Day(DateOnly day, DateTimeOffset now) =>
        (DateOnly.FromDateTime(now.LocalDateTime).DayNumber - day.DayNumber) switch { 0 => "Today", 1 => "Yesterday", _ => null };

    public static string Duration(double seconds) => $"{(int)seconds / 60}:{(int)Math.Round(seconds) % 60:00}";

    public static string Messages(int count) => Count(count, "message");

    public static string Members(Chat chat) => Count(chat.Members.Count + 1, "member");

    static string Count(int count, string name) => $"{count.ToString("N0", culture)} {name}{(count == 1 ? "" : "s")}";

    /// <summary>Text in one line, without the marks of Markdown. A comma separates the items of a list.</summary>
    public static string PlainText(string text)
    {
        text = Fence().Replace(text, "");
        text = Marks().Replace(text, "$2");
        text = Links().Replace(text, "$1");
        var lines = text.Split('\n').Where(line => line.Trim().Length > 0).ToArray();
        return string.Concat(lines.Select((line, index) =>
        {
            var separator = index == 0 ? "" : ListMark().IsMatch(line) && ListMark().IsMatch(lines[index - 1]) ? ", " : " ";
            return separator + ListMark().Replace(line, "").Trim();
        }));
    }

    /// <summary>One line for the list of chats, for quotes, and for assistive technology.</summary>
    public static string Summary(Message message)
    {
        var text = PlainText(message.Text);
        if (message.Sticker is { } sticker) return $"{Stickers.Find(sticker)?.Emoji} Sticker".Trim();
        if (message.Poll is { } poll) return $"Poll: {poll.Question}";
        if (message.Voice is { } voice) return $"Voice message, {Duration(voice.Duration)}";
        if (text.Length > 0) return text;
        if (message.Contact is { } contact) return $"Contact: {People.Name(contact)}";
        if (message.Photos.Count > 0) return message.Photos.Count > 1 ? $"{message.Photos.Count} photos" : "Photo";
        if (message.Video is not null) return "Video";
        if (message.Files.Count > 0) return string.Join(", ", message.Files.Select(file => file.Name));
        return message.Place is { } place ? $"Place: {place.Name}" : "Message";
    }

    /// <summary>With the name of the author, where it is not clear.</summary>
    public static string SummaryInChat(Chat chat, Message message) =>
        !message.Event && chat.Kind is ChatKind.Person or ChatKind.Group && (message.IsMine || chat.Kind == ChatKind.Group)
            ? $"{People.FirstName(message.Author)}: {Summary(message)}" : Summary(message);

    public static string Author(Chat chat, Message message) => message.Author == "channel" ? chat.Title : People.Name(message.Author);

    /// <summary>The second line under the name of a chat.</summary>
    public static string Description(Chat chat, IReadOnlyList<string> typing, DateTimeOffset now)
    {
        if (typing.Count > 0) return chat.Kind == ChatKind.Person ? "typing…" : $"{string.Join(", ", typing.Select(People.FirstName))} typing…";
        return chat.Kind switch
        {
            ChatKind.Group => Members(chat),
            ChatKind.Channel => Count(chat.Subscribers, "subscriber"),
            ChatKind.Saved => "Only you see these messages",
            _ => People.Find(chat.Members.FirstOrDefault()?.Id) switch
            {
                null => "",
                { IsOnline: true } => "online",
                var person => $"last seen {Time(now - person.LastSeen!.Value, now)}",
            },
        };
    }

    /// <summary>A message with one to three emoji and nothing else shows them large.</summary>
    public static bool IsLargeEmoji(Message message)
    {
        if (message.Text.Length is 0 or > 60 || message.ReplyTo is not null || message.ForwardedFrom is not null) return false;
        var signs = new StringInfo(message.Text.Replace(" ", ""));
        return signs.LengthInTextElements is > 0 and <= 3
            && Enumerable.Range(0, signs.LengthInTextElements).All(index => IsEmoji(signs.SubstringByTextElements(index, 1)));

        // Digits and signs such as © are an emoji only with a variation selector.
        static bool IsEmoji(string sign) => sign.Contains('\ufe0f') || char.IsSurrogate(sign[0]) && char.ConvertToUtf32(sign, 0) >= 0x1F000
            || sign[0] is '⌚' or '⌛' or '⏩' or '⏰' or '⏳' or '☔' or '☕' or '♿' or '⚓' or '⚡' or '⚽' or '⚾' or '⛄' or '⛅' or '⛔' or '⛪' or '⛲' or '⛳' or '⛵' or '⛺' or '⛽'
                or '✅' or '✊' or '✋' or '✨' or '❌' or '❎' or '❓' or '❔' or '❕' or '❗' or '➕' or '➖' or '➗' or '➰' or '➿' or '⬛' or '⬜' or '⭐' or '⭕';
    }

    /// <summary>Makes links from names such as @ada. Code stays as it is.</summary>
    public static string LinkNames(string text) => Names().Replace(text, match =>
        match.Groups[1].Success || People.FindUsername(match.Groups[2].Value) is not { } person ? match.Value : $"[@{person.Username}]({Navigator.Address(person.Id)})");

    /// <summary>Part of a text around the first result.</summary>
    public static string Cut(string text, string query)
    {
        var start = text.IndexOf(query, StringComparison.OrdinalIgnoreCase) - 24;
        return start > 0 ? $"…{text[(text.IndexOf(' ', start) + 1)..]}" : text;
    }

    [GeneratedRegex(@"```\w*\n?")]
    private static partial Regex Fence();

    [GeneratedRegex(@"(\*\*|__|~~|`|\*)(\S(?:.*?\S)?)\1")]
    private static partial Regex Marks();

    [GeneratedRegex(@"\[([^\]]+)\]\([^)]+\)")]
    private static partial Regex Links();

    [GeneratedRegex(@"^\s*(?:[-*+]|\d+\.)\s+(?:\[[ x]\]\s+)?")]
    private static partial Regex ListMark();

    [GeneratedRegex(@"(```[\s\S]*?```|`[^`]*`)|(?<=^|[\s(])@(\w+)")]
    private static partial Regex Names();
}
