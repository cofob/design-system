using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Cofob.Messenger;

/// <summary>The first chats and messages. They are the same for each start time.</summary>
sealed record Seed(IReadOnlyDictionary<string, Chat> Chats, IReadOnlyDictionary<string, IReadOnlyList<Message>> Messages, IReadOnlyList<Folder> Folders)
{
    public static JsonSerializerOptions Options { get; } = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        IgnoreReadOnlyProperties = true,
    };

    /// <summary>Some minutes before now, or a day before today and a time.</summary>
    sealed record When(int Minutes = 0, int Day = 0, string? Time = null)
    {
        public DateTimeOffset Before(DateTimeOffset now) => Time is null
            ? now.AddMinutes(-Minutes)
            : new(now.LocalDateTime.Date.AddDays(-Day) + TimeSpan.Parse(Time, CultureInfo.InvariantCulture));
    }

    public static Seed Create(DateTimeOffset now)
    {
        using var data = JsonDocument.Parse(Resources.Text("seed.json"));
        var root = data.RootElement;
        var messages = new Dictionary<string, IReadOnlyList<Message>>();
        var chats = new Dictionary<string, Chat>();
        foreach (var item in root.GetProperty("chats").EnumerateArray())
        {
            var chat = item.Deserialize<Chat>(Options)!;
            var list = chat.Id == "frontend" ? LongChat.Create(now)
                : root.GetProperty("conversations").TryGetProperty(chat.Id, out var lines) ? Read(lines, now) : [];
            var unread = item.TryGetProperty("unread", out var count) ? count.GetInt32() : 0;
            messages[chat.Id] = list;
            chats[chat.Id] = chat with { ReadTime = list.Length > unread ? list[^(1 + unread)].Time : now };
        }
        return new(chats, messages, root.GetProperty("folders").Deserialize<Folder[]>(Options)!);
    }

    static Message[] Read(JsonElement lines, DateTimeOffset now)
    {
        var messages = new List<Message>();
        foreach (var line in lines.EnumerateArray())
        {
            var message = line.Deserialize<Message>(Options)!;
            var time = line.GetProperty("when").Deserialize<When>(Options)!.Before(now);
            // Shortly after midnight, "yesterday evening" can be later than "some hours ago".
            if (messages.Count > 0 && time < messages[^1].Time.AddMinutes(1)) time = messages[^1].Time.AddMinutes(1);
            messages.Add(message with
            {
                Time = time,
                Voice = message.Voice is { Waveform: null } voice ? VoiceSound.Create(voice) : message.Voice,
                Status = !message.IsMine ? MessageStatus.None : message.Id == "j2" ? MessageStatus.Sent : MessageStatus.Read,
            });
        }
        return [.. messages];
    }
}
