using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>Parts of a service that more than one page shows.</summary>
static class ServiceParts
{
    /// <summary>The name of a member, or the ID of a member who is not in the list any more.</summary>
    public static string NameOf(Store store, string memberId) => store.Members.Find(memberId)?.Name ?? memberId;

    /// <summary>The actions for a service, in the table and on its page.</summary>
    public static MenuFlyout Menu(Session session, Service service)
    {
        var (store, navigator, id) = (session.Store, session.Navigator, service.Id);
        var isRunning = service.Status == ServiceStatus.Running;
        var delete = Parts.MenuItem("Delete", () =>
        {
            if (navigator.Location.Segments.Count > 1) navigator.Go("/services");
            _ = store.DeleteServices(new[] { id });
        });
        delete.Tone = CfTone.Danger;
        return new()
        {
            Items =
            {
                Parts.MenuItem("Logs", () => navigator.Go($"/services/{id}/logs")),
                Parts.MenuItem("Variables", () => navigator.Go($"/services/{id}/variables")),
                new MenuFlyoutSeparator(),
                Parts.MenuItem("Deploy", () => store.Deploy(id)),
                Parts.MenuItem("Restart", () => store.RestartServices(new[] { id }), isRunning),
                Parts.MenuItem(isRunning ? "Stop" : "Start", () => _ = store.SetServicesRunning(new[] { id }, !isRunning)),
                Parts.MenuItem("Back up now", () => store.CreateBackup(id)),
                new MenuFlyoutSeparator(),
                delete,
            },
        };
    }

    /// <summary>The newest deployments with links to their pages.</summary>
    public static UIElement Deployments(Session session, IReadOnlyList<Deployment> deployments, bool hasService = false)
    {
        if (deployments.Count == 0) return new CfEmptyState { Title = "No deployments" };
        var line = new CfTimeline();
        AutomationProperties.SetName(line, "Deployments");
        foreach (var deployment in deployments)
        {
            var status = Status.Of(deployment);
            line.Items.Add(new CfTimelineItem
            {
                Title = Parts.Link(session, hasService ? $"{deployment.ServiceId} {deployment.Version}" : $"{deployment.Version}", deployment.Address),
                Time = Format.AgoText(deployment.StartedAt),
                Content = $"{deployment.Message}, {NameOf(session.Store, deployment.MemberId)}",
                Tone = status.Tone,
                ToneLabel = status.Text,
            });
        }
        return line;
    }

    /// <summary>What <see cref="Deployments"/> shows. Without a change, the page keeps its elements.</summary>
    public static object Key(Store store, IReadOnlyList<Deployment> deployments) =>
        string.Join('\n', deployments.Select(own => $"{own.Id} {own.Status} {NameOf(store, own.MemberId)}"));

    public static CfCard Details(Session session, Service service)
    {
        var id = service.Id;
        var version = new CfInline { Gap = CfGap.Xs, Align = CfAlign.Center };
        if (service.Version == 0) version.Children.Add(Parts.Text("No version yet", size: CfSize.Md));
        else
        {
            version.Children.Add(Parts.Link(session, $"{service.Version}", Deployment.AddressOf(id, service.Version)));
            version.Children.Add(Format.AgoText(service.DeployedAt));
        }
        var list = new CfDescriptionList { Layout = CfDescriptionLayout.SideBySide, IsDivided = true, TermWidth = 112 };
        if (service.Type == ServiceType.Web) list.Children.Add(Parts.Code("Address", $"https://{id}.example.com"));
        list.Children.Add(Parts.Code("Internal", $"{id}.internal:8080"));
        list.Children.Add(Parts.Code("Repository", service.Repository));
        list.Children.Add(new CfDescription { Term = "Branch", Content = service.Branch });
        list.Children.Add(new CfDescription { Term = "Region", Content = $"{service.Region}" });
        list.Children.Add(new CfDescription { Term = "Size", Content = $"{Format.Number(service.Instances)} × {Format.Memory(service.Memory)}" });
        list.Children.Add(new CfDescription { Term = "Version", Content = version });
        return Parts.Panel("Details", list, description: service.Description);
    }
}
