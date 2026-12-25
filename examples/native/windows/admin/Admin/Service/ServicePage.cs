using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>A service with its tabs. Each tab has its own address.</summary>
sealed partial class ServicePage : PageView
{
    static readonly (string Path, string Title)[] tabs =
        [("", "Summary"), ("deployments", "Deployments"), ("logs", "Logs"), ("variables", "Variables"), ("settings", "Settings")];

    readonly Session session;
    readonly string id;
    readonly PageLayout layout = new();
    readonly BreadcrumbBar path = new();
    readonly SelectorBar bar = new() { Margin = new(-12, 0, 0, 0) };
    readonly LoadView body = new(), status = new(), actions = new(), details = new(), deployments = new();
    readonly ContentControl tab = new() { IsTabStop = false, HorizontalContentAlignment = HorizontalAlignment.Stretch };
    readonly StackPanel content;
    readonly CfGrid side;
    bool isUpdating;

    public ServicePage(Session session, string id)
    {
        (this.session, this.id) = (session, id);
        AutomationProperties.SetName(path, "Path");
        AutomationProperties.SetName(bar, $"Pages of {id}");
        path.ItemClicked += (_, args) => session.Navigator.Go(args.Index == 0 ? "/services" : $"/services/{id}");
        foreach (var (_, title) in tabs) bar.Items.Add(new SelectorBarItem { Text = title });
        bar.SelectionChanged += (_, _) => GoToTab();
        content = new() { Gap = CfGap.Lg, Children = { bar, tab } };
        side = new() { Columns = 2, MinColumnWidth = 432, Children = { details, Parts.Panel("Recent deployments", deployments) } };
        (layout.Title, layout.Before, layout.Status, layout.Actions, layout.Body) = (id, path, status, actions, body);
        layout.IsWideChanged += (_, _) => ShowSide();
        Content = layout;
    }

    Location Location => session.Navigator.Location;

    string Tab => Location.Segment(2) ?? "";

    int? Version => Tab == "deployments" && int.TryParse(Location.Segment(3), NumberStyles.None, CultureInfo.InvariantCulture, out var version) ? version : null;

    internal override string Title => Version is { } version ? $"{id} {version}" : $"{id}: {tabs.FirstOrDefault(own => own.Path == Tab).Title ?? "Summary"}";

    internal override void Reload()
    {
        _ = session.Store.Services.Load();
        _ = session.Store.Deployments.Load();
    }

    internal override bool FocusSearch() => (tab.Content as ServiceTab)?.FocusSearch() == true;

    internal override void Close() => (tab.Content as ServiceTab)?.Close();

    internal override void Update()
    {
        var store = session.Store;
        var service = store.Services.Find(id);
        store.Deployments.LoadOnce();
        store.Backups.LoadOnce();
        store.Incidents.LoadOnce();
        store.Members.LoadOnce();
        ShowPath();
        body.Show("service", [store.Services], () => service is null, () => service is null
            ? new CfEmptyState { Title = $"No service with the name {id}", Action = Parts.Button("All services", () => session.Navigator.Go("/services")) }
            : content);
        ShowSide();
        if (service is null)
        {
            (layout.Status, layout.Actions) = (null, null);
            return;
        }
        (layout.Status, layout.Actions) = (status, actions);
        var state = Status.Of(store, service);
        status.Show(state, state.Create);
        var isDeploying = store.Deployments.Items.Any(own => own.ServiceId == id && own.Status == DeploymentStatus.Running);
        actions.Show((isDeploying, service.Status), () => Actions(service, isDeploying));
        details.Show(service, () => ServiceParts.Details(session, service));
        Deployment[] newest = [.. store.Deployments.Items.Where(own => own.ServiceId == id).OrderByDescending(own => own.StartedAt).Take(8)];
        deployments.Show("deployments", [store.Deployments], () => ServiceParts.Key(store, newest), () => ServiceParts.Deployments(session, newest));
        ShowTab(service);
    }

    StackPanel Actions(Service service, bool isDeploying)
    {
        var deploy = Parts.Button("Deploy", () => session.Store.RunSafely(
            $"{id} is not deploying",
            async () => session.Navigator.Go((await session.Store.StartDeployment(id)).Address)));
        deploy.IsEnabled = !isDeploying;
        var more = Parts.IconButton(Icons.More, $"Actions for {id}", () => { }, CfSize.Md);
        more.Flyout = ServiceParts.Menu(session, service);
        return new() { Orientation = Orientation.Horizontal, Gap = CfGap.Sm, Children = { deploy, more } };
    }

    void ShowPath()
    {
        string[] next = Version is { } version ? ["Services", id, $"Deployment {version}"] : ["Services", id];
        if ((path.ItemsSource as string[])?.SequenceEqual(next) != true) path.ItemsSource = next;
    }

    // ---- The tabs ----

    void GoToTab()
    {
        if (isUpdating || bar.SelectedItem is null) return;
        var next = tabs[bar.Items.IndexOf(bar.SelectedItem)].Path;
        if (next != Tab) session.Navigator.Go(next.Length == 0 ? $"/services/{id}" : $"/services/{id}/{next}");
        // A tab with changes asks first, and the bar shows the open tab until then.
        Select();
    }

    void Select()
    {
        isUpdating = true;
        bar.SelectedItem = bar.Items[Math.Max(0, Array.FindIndex(tabs, own => own.Path == Tab))];
        isUpdating = false;
    }

    void ShowTab(Service service)
    {
        Select();
        var key = (Tab, Version);
        if (tab.Tag is not ValueTuple<string, int?> shown || shown != key)
        {
            (tab.Content as ServiceTab)?.Close();
            tab.Tag = key;
            tab.Content = Tab switch
            {
                "deployments" when Version is { } version => new DeploymentTab(session, id, version),
                "deployments" => new DeploymentsTab(session, id),
                "logs" => new LogsTab(session, id),
                "variables" => new VariablesTab(session, id),
                "settings" => new SettingsTab(session, service),
                _ => new SummaryTab(session, service),
            };
        }
        ((ServiceTab)tab.Content).Update(service);
    }

    /// <summary>In a small window, only the summary has the details, under its content.</summary>
    void ShowSide()
    {
        var next = session.Store.Services.Find(id) is not null && (layout.IsWide || Tab.Length == 0) ? side : null;
        if (!ReferenceEquals(layout.Side, next)) layout.Side = next;
    }
}
