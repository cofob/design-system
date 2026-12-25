using Cofob.DesignSystem;

namespace Cofob.Admin.UI;

/// <summary>Finds pages, actions, services, and members.</summary>
static class CommandPalette
{
    static readonly (string Label, string Path, string Keywords)[] pages =
    [
        ("Overview", "/", "traffic incidents quotas"),
        ("Services", "/services", "apps"),
        ("Services that failed", "/services?status=Failed", "errors broken"),
        ("Backups", "/backups", "restore import"),
        ("Members", "/members", "people team invitations"),
        ("Access", "/members/access", "roles permissions"),
        ("Account", "/account", "settings language time zone density"),
    ];

    static readonly (string Label, string Path)[] servicePages =
        [("Summary", ""), ("Deployments", "/deployments"), ("Logs", "/logs"), ("Variables", "/variables"), ("Settings", "/settings")];

    public static Task Open(Session session)
    {
        var (store, isFailing) = (session.Store, session.Store.Settings.IsFailing);
        return session.Show(new CfCommandPalette
        {
            Placeholder = "Pages, actions, services, members",
            Groups =
            {
                Group("Pages", pages.Select(page => Page(session, page.Label, page.Path, keywords: page.Keywords))),
                Group(
                    "Actions",
                    new[]
                    {
                        Page(session, "Add a service", "/services?dialog=add"),
                        new CfCommand
                        {
                            Label = "Deploy a service",
                            Groups = { Group("Services", store.Services.Items.Select(service => service.Id).Order(StringComparer.Ordinal).Select(id => Action(id, () => store.Deploy(id)))) },
                        },
                        Page(session, "Invite members", "/members?dialog=invite"),
                        Page(session, "Import a backup", "/backups?dialog=import"),
                        new CfCommand
                        {
                            Label = "Change the theme",
                            Keywords = "dark light",
                            Groups = { Group("Theme", Enum.GetValues<Theme>().Select(theme => Action($"{theme}", () => store.Change(settings => settings with { Theme = theme })))) },
                        },
                        Action(isFailing ? "Turn off request failures" : "Turn on request failures", () => store.Change(settings => settings with { IsFailing = !isFailing })),
                        Action("Show the keyboard shortcuts", () => ShortcutsDialog.Open(session), "F1"),
                    }),
            },
            Search = (text, _) => Find(session, text),
        });
    }

    static CfCommandGroup Group(string label, IEnumerable<CfCommand> commands)
    {
        var group = new CfCommandGroup { Label = label };
        foreach (var command in commands) group.Commands.Add(command);
        return group;
    }

    static CfCommand Action(string label, Action action, string shortcut = "") => new() { Label = label, Action = action, Shortcut = shortcut };

    static CfCommand Page(Session session, string label, string path, string description = "", string keywords = "") =>
        new() { Label = label, Description = description, Keywords = keywords, Action = () => session.Navigator.Go(path) };

    /// <summary>Asks the server while the person types.</summary>
    static async Task<IReadOnlyList<CfCommandGroup>> Find(Session session, string text)
    {
        var api = session.Store.Api;
        var (services, members) = (api.Send(server => server.GetServices()), api.Send(server => server.GetMembers()));
        await Task.WhenAll(services, members);
        CfCommandGroup[] groups =
        [
            Group("Services", (await services).Where(service => Matches($"{service.Id} {service.Description}")).Take(8).Select(service => new CfCommand
            {
                Label = service.Id,
                Description = service.Description,
                Groups = { Group(service.Id, servicePages.Select(page => Page(session, page.Label, $"/services/{service.Id}{page.Path}"))) },
            })),
            Group("Members", (await members).Where(member => Matches($"{member.Name} {member.Email}")).Take(5)
                .Select(member => Page(session, member.Name, $"/members?q={Uri.EscapeDataString(member.Email)}", member.Email))),
        ];
        return groups.Where(group => group.Commands.Count > 0).ToArray();

        bool Matches(string value) => value.Contains(text, StringComparison.OrdinalIgnoreCase);
    }
}
