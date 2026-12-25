using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The incidents with their history. The open ones are first.</summary>
sealed partial class IncidentsView : StackPanel
{
    readonly Session session;
    readonly Dictionary<string, (Incident Incident, Expander Row)> rows = [];

    public IncidentsView(Session session) => this.session = session;

    /// <summary>A row that did not change stays, so an open one does not close.</summary>
    public void Show(IReadOnlyList<Incident> incidents)
    {
        Incident[] sorted = [.. incidents.OrderBy(incident => incident.Status).ThenByDescending(incident => incident.StartedAt)];
        var next = new List<UIElement>();
        foreach (var incident in sorted)
        {
            if (!rows.TryGetValue(incident.Id, out var row)) row = (incident, Create(incident));
            else if (row.Incident != incident)
            {
                var focus = FocusKeeper.NameIn(row.Row);
                Fill(row.Row, incident);
                if (focus is not null) FocusKeeper.Return(row.Row, focus);
            }
            rows[incident.Id] = (incident, row.Row);
            next.Add(row.Row);
        }
        if (next.Count == 0) next.Add(new CfEmptyState { Title = "No incidents" });
        if (Children.SequenceEqual(next)) return;
        Children.Clear();
        foreach (var element in next) Children.Add(element);
    }

    Expander Create(Incident incident)
    {
        var row = new Expander { HorizontalAlignment = HorizontalAlignment.Stretch, HorizontalContentAlignment = HorizontalAlignment.Stretch };
        Fill(row, incident);
        return row;
    }

    void Fill(Expander row, Incident incident)
    {
        var tone = incident.Status switch { IncidentStatus.Open => CfTone.Danger, IncidentStatus.Acknowledged => CfTone.Warning, _ => CfTone.Success };
        row.Header = new CfInline
        {
            Gap = CfGap.Sm,
            Align = CfAlign.Center,
            Children =
            {
                new TextBlock { Text = incident.Title, TextWrapping = TextWrapping.Wrap },
                new CfBadge { Content = $"{incident.Status}", Tone = tone, Size = CfSize.Sm },
            },
        };
        AutomationProperties.SetName(row, $"{incident.Title}, {incident.Status}");
        var line = new CfTimeline();
        AutomationProperties.SetName(line, incident.Title);
        foreach (var update in incident.Updates) line.Items.Add(new CfTimelineItem { Title = update.Text, Time = Format.DateAndTime(update.Time) });
        var actions = new CfInline { Gap = CfGap.Sm, Align = CfAlign.Center };
        if (incident.Status == IncidentStatus.Open) actions.Children.Add(Set("Acknowledge", IncidentStatus.Acknowledged, "{0} works on it.", CfVariant.Primary));
        if (incident.Status != IncidentStatus.Resolved) actions.Children.Add(Set("Resolve", IncidentStatus.Resolved, "Closed by {0}.", CfVariant.Secondary));
        actions.Children.Add(Parts.Link(session, $"Open {incident.ServiceId}", $"/services/{incident.ServiceId}"));
        row.Content = new StackPanel { Gap = CfGap.Md, Children = { line, actions } };

        Button Set(string text, IncidentStatus status, string update, CfVariant variant) => Parts.Button(
            text,
            () => _ = session.Store.SetIncidentStatus(incident, status, string.Format(Format.Culture, update, session.Store.Me?.Name ?? "Someone")),
            variant,
            CfSize.Sm);
    }
}
