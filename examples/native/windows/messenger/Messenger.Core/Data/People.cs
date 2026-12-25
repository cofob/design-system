namespace Cofob.Messenger;

public static class People
{
    public const string Me = "me";

    static readonly Person[] all =
    [
        new(Me, "Robin Vale", "robin", "+00 555 0100"),
        new("ada", "Ada Reyes", "ada", "+00 555 0112", "Maps, trails, and tea."),
        new("tomas", "Tomas Lind", "tomas", "+00 555 0127", "Carpenter. I answer in the evening.", TimeSpan.FromMinutes(25)),
        new("mei", "Mei Okafor", "mei", "+00 555 0134", "Frontend developer."),
        new("jonas", "Jonas Weir", "jonas", "+00 555 0148", "Away until Monday.", TimeSpan.FromMinutes(1500)),
        new("priya", "Priya Sand", "priya", "+00 555 0153", "Designer."),
        new("leo", "Leo Marsh", "leo", "+00 555 0166", LastSeen: TimeSpan.FromMinutes(190)),
        new("nora", "Nora Quist", "nora", "+00 555 0171", "Reads two books at the same time.", TimeSpan.FromMinutes(4400)),
        new("sam", "Sam Oduya", "sam", "+00 555 0189", "Backend developer."),
    ];

    /// <summary>Everyone except the user.</summary>
    public static IReadOnlyList<Person> Contacts { get; } = [.. all.Skip(1)];

    public static Person User => all[0];

    public static Person? Find(string? id) => all.FirstOrDefault(person => person.Id == id);

    public static Person? FindUsername(string username) => all.FirstOrDefault(person => person.Username == username);

    public static string Name(string id) => Find(id)?.Name ?? "Deleted account";

    public static string FirstName(string id) => Find(id)?.FirstName ?? "Deleted account";
}
