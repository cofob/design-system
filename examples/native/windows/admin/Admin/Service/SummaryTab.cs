using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The incidents, the availability, and the traffic of a service.</summary>
sealed partial class SummaryTab : ServiceTab
{
    readonly Session session;
    readonly IncidentsView incidents;
    readonly CfCard incidentCard;
    readonly LoadView uptime = new();
    readonly TrafficView traffic;
    IReadOnlyList<Hour> shown;

    public SummaryTab(Session session, Service service)
    {
        this.session = session;
        shown = service.Hours;
        incidents = new(session);
        incidentCard = Parts.Panel("Incidents", incidents);
        traffic = new(service.Hours);
        Content = new StackPanel
        {
            Gap = CfGap.Md,
            Children = { incidentCard, Parts.Panel("Availability in 90 days", uptime), Parts.Panel("Requests by hour", traffic) },
        };
    }

    internal override void Update(Service service)
    {
        Incident[] own = [.. session.Store.Incidents.Items.Where(incident => incident.ServiceId == service.Id)];
        incidents.Show(own);
        incidentCard.Visibility = own.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        uptime.Show(service.Uptime, () => Uptime(service));
        if (!ReferenceEquals(shown, service.Hours)) traffic.Show(service.Hours);
        shown = service.Hours;
    }

    static CfUptimeBar Uptime(Service service)
    {
        var downtime = service.Uptime.Sum(day => day.DowntimeMinutes);
        return new()
        {
            Label = service.Id,
            ValueText = Format.Percent(1 - downtime / (service.Uptime.Count * 24 * 60.0)),
            Periods = service.Uptime.Select(Period).ToArray(),
        };

        static CfUptimePeriod Period(UptimeDay day) => day.DowntimeMinutes switch
        {
            0 => new(Format.Day(day.Time), "Available", CfTone.Success),
            < 30 => new(Format.Day(day.Time), "Short interruption", CfTone.Warning, Format.Duration(TimeSpan.FromMinutes(day.DowntimeMinutes))),
            _ => new(Format.Day(day.Time), "Interruption", CfTone.Danger, Format.Duration(TimeSpan.FromMinutes(day.DowntimeMinutes))),
        };
    }
}
