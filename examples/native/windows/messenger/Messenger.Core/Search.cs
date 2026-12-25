namespace Cofob.Messenger;

public sealed record FoundMessage(Chat Chat, Message Message);

/// <summary>The results of a search in all chats.</summary>
/// <param name="Messages">All messages, the newest one first.</param>
public sealed record SearchResults(IReadOnlyList<Chat> Chats, IReadOnlyList<Person> People, IReadOnlyList<FoundMessage> Messages)
{
    public static SearchResults Find(Store store, string query)
    {
        Chat[] chats = [.. store.SortedChats.Where(chat => Matches(chat.Title))];
        return new(
            chats,
            [.. Messenger.People.Contacts.Where(person => chats.All(chat => chat.Id != person.Id) && (Matches(person.Name) || Matches($"@{person.Username}")))],
            [
                .. store.Chats.SelectMany(chat => store.Messages(chat.Id).Select(message => new FoundMessage(chat, message)))
                    .Where(found => !found.Message.Event && Matches(found.Message.Text)).OrderByDescending(found => found.Message.Time),
            ]);

        bool Matches(string text) => text.Contains(query, StringComparison.OrdinalIgnoreCase);
    }
}
