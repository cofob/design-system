using System.Collections.ObjectModel;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Admin.UI;

/// <summary>A deployment in the table.</summary>
public sealed partial class DeploymentRow(string id) : Row(id)
{
    Deployment? deployment;

    public string Version => $"{deployment?.Version}";

    public string Address => deployment?.Address ?? "";

    public Status Status { get; private set; } = new("", default);

    public string Message => deployment?.Message ?? "";

    /// <summary>The commit and the member.</summary>
    public string Details { get; private set; } = "";

    public DateTimeOffset? StartedAt => deployment is null ? null : Format.Ago(deployment.StartedAt);

    public string Duration => deployment?.FinishedAt is { } end ? Format.Duration(end - deployment.StartedAt) : "";

    public Visibility IsLive { get; private set; }

    public Visibility CanRollBack { get; private set; }

    /// <summary>No other deployment runs.</summary>
    public bool IsReady { get; private set; }

    public string RollBackLabel => $"Roll back to version {Version}";

    public string Language => Format.Culture.Name;

    internal Deployment Deployment => deployment!;

    internal void Show(Deployment next, string member, bool isLive, bool isReady)
    {
        var details = $"{next.Commit}, {member}";
        var visibility = isLive ? Visibility.Visible : Visibility.Collapsed;
        if (deployment == next && Details == details && IsLive == visibility && IsReady == isReady) return;
        (deployment, Details, IsLive, IsReady) = (next, details, visibility, isReady);
        Status = Status.Of(next);
        CanRollBack = !isLive && next.Status == DeploymentStatus.Succeeded ? Visibility.Visible : Visibility.Collapsed;
        Changed();
    }
}

/// <summary>The deployments of a service, and the way back to an older version.</summary>
sealed partial class DeploymentsTab : ServiceTab
{
    readonly Session session;
    readonly string serviceId;
    readonly ObservableCollection<DeploymentRow> rows = [];
    int version;

    public DeploymentsTab(Session session, string serviceId)
    {
        (this.session, this.serviceId) = (session, serviceId);
        InitializeComponent();
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(Table, $"Deployments of {serviceId}");
        Table.ItemsSource = rows;
        Table.Empty = new CfEmptyState { Title = "No deployments" };
    }

    internal override void Update(Service service)
    {
        var store = session.Store;
        version = service.Version;
        Failure.Show("deployments", store.Deployments, Table);
        Deployment[] own = [.. store.Deployments.Items.Where(deployment => deployment.ServiceId == serviceId).OrderByDescending(deployment => deployment.Version)];
        var isReady = own.All(deployment => deployment.Status != DeploymentStatus.Running);
        Rows.Show(rows, own, id => new(id), (row, item) => row.Show(item, ServiceParts.NameOf(store, item.MemberId), item.Version == version, isReady));
    }

    void Open(object sender, RoutedEventArgs args) => session.Navigator.Go((string)((FrameworkElement)sender).Tag);

    async void RollBack(object sender, RoutedEventArgs args)
    {
        if (rows.FirstOrDefault(row => row.Id == (string)((FrameworkElement)sender).Tag) is not { Deployment: var target }) return;
        var dialog = new CfConfirmDialog
        {
            Title = $"Roll back {serviceId} to version {target.Version}?",
            Description = $"Version {version} stops after the new instances answer. The variables do not change.",
            PrimaryButtonText = "Roll back",
            Action = () => session.Store.StartDeployment(serviceId, target.Version),
            FormatError = error => error.Message,
        };
        await session.Show(dialog);
    }
}
