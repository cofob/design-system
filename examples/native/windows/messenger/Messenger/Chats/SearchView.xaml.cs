using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>A chat, a person, or a message.</summary>
/// <param name="Label">The first line.</param>
/// <param name="Description">The second line.</param>
/// <param name="Time">The time of a message.</param>
/// <param name="Query">The text to mark.</param>
/// <param name="CreateAvatar">Makes the picture. An element can be in one row only.</param>
/// <param name="Open">Opens the result.</param>
public sealed record SearchRow(string Label, string Description, string Time, string Query, Func<UIElement>? CreateAvatar, Action Open)
{
    public object? Avatar => CreateAvatar?.Invoke();
}

public sealed partial class SearchGroup(string title, IEnumerable<SearchRow> rows) : List<SearchRow>(rows)
{
    public string Title => title;
}

/// <summary>The results of a search in all chats.</summary>
sealed partial class SearchView : UserControl
{
    const int limit = 40;

    readonly Session session;
    string query = "";
    SearchResults? last;

    public SearchView(Session session, string query)
    {
        this.session = session;
        InitializeComponent();
        Find(query);
    }

    /// <summary>Searches again after a new message.</summary>
    public void Update() => Show(false);

    public void Find(string text)
    {
        query = text;
        Show(true);
    }

    public void FocusFirst()
    {
        if (List.Items.FirstOrDefault() is { } first) (List.ContainerFromItem(first) as Control)?.Focus(FocusState.Keyboard);
    }

    void Show(bool isNew)
    {
        var (store, navigator) = (session.Store, session.Navigator);
        var results = SearchResults.Find(store, query);
        // The list keeps its position and its focus if the same results come again.
        if (!isNew && last is not null && last.Messages.Select(found => found.Message).SequenceEqual(results.Messages.Select(found => found.Message))
            && last.Chats.Select(chat => chat.Id).SequenceEqual(results.Chats.Select(chat => chat.Id))) return;
        last = results;
        SearchGroup[] groups =
        [
            new("Chats", results.Chats.Select(chat => new SearchRow(
                chat.Title, "", "", query, () => Parts.Avatar(chat, session.Files, Cofob.DesignSystem.CfSize.Sm), () => navigator.Open(chat.Id)))),
            new("People", results.People.Select(person => new SearchRow(
                person.Name, $"@{person.Username}", "", query, () => Parts.Avatar(person), () => navigator.Open(store.ChatWith(person.Id))))),
            new(results.Messages.Count > limit ? $"Messages, {limit} of {results.Messages.Count}" : "Messages", results.Messages.Take(limit).Select(found => new SearchRow(
                found.Chat.Kind == ChatKind.Group ? $"{Format.Author(found.Chat, found.Message)} · {found.Chat.Title}" : found.Chat.Title,
                Format.Cut(Format.PlainText(found.Message.Text), query),
                Format.Time(found.Message.Time, store.Now),
                query,
                null,
                () => navigator.Open(found.Chat.Id, found.Message.Id)))),
        ];
        Groups.Source = groups.Where(group => group.Count > 0).ToArray();
        Empty.Visibility = groups.All(group => group.Count == 0) ? Visibility.Visible : Visibility.Collapsed;
    }

    void Open(object sender, ItemClickEventArgs args) => ((SearchRow)args.ClickedItem).Open();
}
