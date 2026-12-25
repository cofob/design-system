using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>What happened to a message after a person sent it.</summary>
public enum CfMessageStatus
{
    /// <summary>The message has no status.</summary>
    None,

    /// <summary>The message is on its way.</summary>
    Sending,

    /// <summary>The message is on the server.</summary>
    Sent,

    /// <summary>The other person read it.</summary>
    Read,

    /// <summary>The message was not sent.</summary>
    Failed,
}

/// <summary>The look of a message.</summary>
public enum CfMessageVariant
{
    /// <summary>A bubble.</summary>
    Bubble,

    /// <summary>Only the content, for a sticker or a photo.</summary>
    Plain,

    /// <summary>A small text in the center, such as "Ada joined the group".</summary>
    Event,
}

/// <summary>The messages that show the name and the picture of the author.</summary>
public enum CfChatAuthors
{
    /// <summary>All messages.</summary>
    All,

    /// <summary>The messages of other people.</summary>
    Others,

    /// <summary>No message. Assistive technology still reads the name.</summary>
    None,
}

/// <summary>A message of a <see cref="CfChatThread"/>.</summary>
/// <param name="Id">The key of the message. A thread cannot have it twice.</param>
/// <param name="Author">The name of the author.</param>
/// <param name="Text">The text. Assistive technology also reads it if the message has other content.</param>
public sealed partial record CfChatMessage(string Id, string Author, string Text = "")
{
    /// <summary>The time. It also makes the lines between the days.</summary>
    public DateTimeOffset? Time { get; init; }

    /// <summary>A text in place of the time.</summary>
    public string? Timestamp { get; init; }

    /// <summary>The user of the application wrote it.</summary>
    public bool IsOwn { get; init; }

    /// <summary>What happened to the message.</summary>
    public CfMessageStatus Status { get; init; }

    /// <summary>The look.</summary>
    public CfMessageVariant Variant { get; init; }

    /// <summary>The text changed after the author sent it.</summary>
    public bool IsEdited { get; init; }

    /// <summary>The picture of the author. Without it, the thread shows the first letters of the name.</summary>
    public ImageSource? Avatar { get; init; }

    /// <summary>
    /// Makes elements in place of the text, for example a panel with a CfMessageQuote and a text. The thread calls it when the
    /// message comes near the visible part. Use the same function for the same content, so that the elements stay.
    /// </summary>
    public Func<UIElement>? Content { get; init; }

    /// <summary>The address of a link under the text.</summary>
    public Uri? Link { get; init; }

    /// <summary>The text of the link. Without it, the link shows the address.</summary>
    public string? LinkLabel { get; init; }
}

/// <summary>The texts of a <see cref="CfChatThread"/>.</summary>
public sealed partial class CfChatLabels
{
    /// <summary>The status of a message on its way.</summary>
    public string Sending { get; set; } = "Sending";

    /// <summary>The status of a message on the server.</summary>
    public string Sent { get; set; } = "Sent";

    /// <summary>The status of a message that the other person read.</summary>
    public string Read { get; set; } = "Read";

    /// <summary>The status after an error.</summary>
    public string Failed { get; set; } = "Not sent";

    /// <summary>The button that sends a message again.</summary>
    public string Retry { get; set; } = "Retry";

    /// <summary>The line over the first new message, and the button that goes to it.</summary>
    public string NewMessages { get; set; } = "New messages";

    /// <summary>The button that goes to the end.</summary>
    public string LatestMessages { get; set; } = "Latest messages";

    /// <summary>The mark of a message with another text than at first.</summary>
    public string Edited { get; set; } = "Edited";

    /// <summary>The name of a checkbox, before the author and the time.</summary>
    public string Select { get; set; } = "Select message";

    /// <summary>The line about the people who write now.</summary>
    public Func<IReadOnlyList<string>, string> Typing { get; set; } = names => names.Count switch
    {
        1 => $"{names[0]} is typing",
        > 3 => "Several people are typing",
        _ => $"{string.Join(", ", names.Take(names.Count - 1))} and {names[^1]} are typing",
    };

    internal string Of(CfMessageStatus status) => status switch
    {
        CfMessageStatus.Sending => Sending,
        CfMessageStatus.Sent => Sent,
        CfMessageStatus.Read => Read,
        CfMessageStatus.Failed => Failed,
        _ => "",
    };
}

/// <summary>What a row shows because of the messages around it and the settings of the thread.</summary>
/// <param name="Message">The message.</param>
/// <param name="IsFirst">The first message of the thread.</param>
/// <param name="StartsGroup">The message before it has another author, or is from another day.</param>
/// <param name="EndsGroup">The message after it has another author, or is from another day.</param>
/// <param name="Date">The date over the first message of a day.</param>
/// <param name="IsUnread">The line for new messages is over this message.</param>
/// <param name="IsSelected">The state of the checkbox, or null without a checkbox.</param>
/// <param name="IsMarked">The thread shows the message for a moment.</param>
/// <param name="Version">Changes when the texts or the buttons of all rows change.</param>
sealed partial record CfChatRowState(
    CfChatMessage Message, bool IsFirst, bool StartsGroup, bool EndsGroup, string? Date, bool IsUnread, bool? IsSelected, bool IsMarked, int Version)
{
    /// <summary>Groups the messages by author and day.</summary>
    public static List<CfChatRowState> Create(
        IReadOnlyList<CfChatMessage> messages, TimeZoneInfo zone, CultureInfo culture, Func<DateOnly, string?>? dateLabel = null,
        string? unreadFrom = null, IReadOnlyCollection<string>? selected = null, string? marked = null, int version = 0)
    {
        var dates = new string?[messages.Count];
        DateOnly? day = null;
        for (var index = 0; index < messages.Count; index++)
        {
            if (messages[index].Time is not { } time) continue;
            var next = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(time, zone).DateTime);
            if (next == day) continue;
            day = next;
            dates[index] = dateLabel?.Invoke(next) ?? next.ToString(DatePattern(culture), culture);
        }
        var chosen = selected?.ToHashSet();
        var rows = new List<CfChatRowState>(messages.Count);
        for (var index = 0; index < messages.Count; index++)
        {
            var message = messages[index];
            rows.Add(new(message, index == 0, StartsGroup(index), StartsGroup(index + 1), dates[index], message.Id == unreadFrom,
                chosen?.Contains(message.Id), message.Id == marked, version));
        }
        return rows;

        bool StartsGroup(int index) =>
            index == 0 || index >= messages.Count || dates[index] is not null
            || messages[index].Variant == CfMessageVariant.Event || messages[index - 1].Variant == CfMessageVariant.Event
            || messages[index].Author != messages[index - 1].Author || messages[index].IsOwn != messages[index - 1].IsOwn;
    }

    /// <summary>The long date of the language without the day of the week.</summary>
    static string DatePattern(CultureInfo culture) => Weekday().Replace(culture.DateTimeFormat.LongDatePattern, "");

    [GeneratedRegex(@"^dddd[,،]?\s*|[,،]?\s*dddd")]
    private static partial Regex Weekday();
}

/// <summary>A row of the list. It stays the same object when its message changes.</summary>
sealed partial class CfChatEntry(CfChatRowState state)
{
    public string Id => State.Message.Id;

    public CfChatRowState State { get; set; } = state;

    /// <summary>
    /// Makes the rows equal to the next ones with few changes, so that the list keeps its place and the elements of the other
    /// rows. It calls the function for each row that stays with another state.
    /// </summary>
    public static void Merge(ObservableCollection<CfChatEntry> entries, IReadOnlyList<CfChatRowState> next, Action<CfChatEntry, CfChatRowState> changed)
    {
        var ids = next.Select(state => state.Message.Id).ToHashSet();
        for (var index = entries.Count - 1; index >= 0; index--)
        {
            if (!ids.Contains(entries[index].Id)) entries.RemoveAt(index);
        }
        var rest = entries.Select(entry => entry.Id).ToHashSet();
        for (var index = 0; index < next.Count; index++)
        {
            var id = next[index].Message.Id;
            if (index >= entries.Count || entries[index].Id != id)
            {
                CfChatEntry? moved = null;
                if (rest.Contains(id))
                {
                    var from = index;
                    while (entries[from].Id != id) from++;
                    moved = entries[from];
                    entries.RemoveAt(from);
                }
                entries.Insert(index, moved ?? new(next[index]));
            }
            rest.Remove(id);
            if (entries[index].State == next[index]) continue;
            var old = entries[index].State;
            entries[index].State = next[index];
            changed(entries[index], old);
        }
        while (entries.Count > next.Count) entries.RemoveAt(entries.Count - 1);
    }
}
