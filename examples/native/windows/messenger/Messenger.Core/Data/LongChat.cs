namespace Cofob.Messenger;

/// <summary>4000 messages of about three months. The last one is some hours old.</summary>
static class LongChat
{
    public const int Length = 4000;

    static readonly string[] parts = ["sidebar", "search", "date field", "table", "upload", "settings page", "login form", "menu"];
    static readonly string[] states = ["on phones", "in the dark theme", "with a slow network", "after a reload", "in Firefox"];
    static readonly string[] authors = ["mei", "sam", "priya", People.Me, "sam", "mei"];
    static readonly string[] reactions = ["👍", "🎉", "👀"];

    static readonly Func<string, string, string>[] lines =
    [
        (part, state) => $"The {part} has a wrong height {state}.",
        (part, _) => $"I will look at the {part} after lunch.",
        (part, state) => $"The {part} works {state} now.",
        (part, _) => $"Can somebody review the change of the {part}?",
        (part, _) => $"Merged. The {part} is in the next release.",
        (part, state) => $"The test for the {part} fails {state}. The log has no error.",
        (part, _) => $"I removed 40 lines from the {part}, and nothing changed.",
        (_, _) => "Good.",
        (_, _) => "Thanks.",
        (_, _) => "I see the same here.",
        (_, _) => "Done.",
        (_, _) => "The build is green again.",
        (_, _) => "Let us talk about it tomorrow.",
        (part, _) => $"Do we still need the old {part}?",
        (part, state) => $"Two people wrote about the {part}. It is slow {state}, but only with many rows. I measured it: 180 ms for the first view and 12 ms after that.",
        (_, _) => "The fix is one line:\n\n```css\nmin-inline-size: 0;\n```",
        (_, _) => "Run `npm test` before you merge, please.",
        (_, _) => "The plan:\n\n1. Fix the tests\n2. Merge\n3. Release on Thursday",
    ];

    public static Message[] Create(DateTimeOffset now)
    {
        var random = new SeededRandom(7);
        T Pick<T>(T[] list) => list[(int)(random.Next() * list.Length)];
        var end = now.AddHours(-3);
        var time = now.AddDays(-92);
        var step = (end - time) / Length;
        var author = People.Me;
        var messages = new Message[Length];
        for (var index = 0; index < Length; index++)
        {
            if (random.Next() > 0.35) author = Pick(authors);
            time += step * (random.Next() > 0.94 ? 8 : 0.4) * (0.5 + random.Next());
            messages[index] = new()
            {
                Id = $"long-{index}",
                Author = author,
                Time = time,
                Text = Pick(lines)(Pick(parts), Pick(states)),
                Status = author == People.Me ? MessageStatus.Read : MessageStatus.None,
                ReplyTo = index > 10 && random.Next() > 0.92 ? $"long-{index - 1 - (int)(random.Next() * 8)}" : null,
                Reactions = random.Next() > 0.9 ? [new(Pick(reactions), [author == "sam" ? "mei" : "sam"])] : [],
            };
        }
        // The random steps end some days too early.
        var rest = end - time;
        return [.. messages.Select(message => message with { Time = message.Time + rest })];
    }
}
