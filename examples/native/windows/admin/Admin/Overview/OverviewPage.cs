using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The numbers of all services, the incidents, and the last deployments.</summary>
sealed partial class OverviewPage : PageView
{
    readonly Session session;
    readonly LoadView main = new(), quotas = new(), regions = new(), deployments = new(), incidentsLoad = new(), figures = new(), busiest = new();
    readonly IncidentsView incidents;
    IReadOnlyList<Service>? shown;
    TrafficView? traffic;

    public OverviewPage(Session session)
    {
        this.session = session;
        incidents = new(session);
        Content = new PageLayout
        {
            Title = "Overview",
            Actions = Parts.Button("Add service", () => session.Navigator.Go("/services?dialog=add")),
            Body = main,
            Side = new CfGrid
            {
                Columns = 2,
                MinColumnWidth = 432,
                Children =
                {
                    new StackPanel
                    {
                        Gap = CfGap.Md,
                        Children =
                        {
                            Parts.Panel("Incidents", incidentsLoad),
                            Parts.Panel("Quotas", quotas),
                            Parts.Panel("Requests by region in 24 hours", regions),
                        },
                    },
                    Parts.Panel("Recent deployments", deployments, Parts.Link(session, "By service", "/services?sort=-Deployed")),
                },
            },
        };
    }

    internal override string Title => "Overview";

    internal override void Reload() => session.Store.Reload();

    internal override void Update()
    {
        var store = session.Store;
        main.Show("services", [store.Services, store.Deployments], () => "Ready", () => new StackPanel
        {
            Gap = CfGap.Md,
            Children =
            {
                figures,
                Parts.Panel("Requests by hour", traffic = new(Traffic.SumHours(store.Services.Items))),
                Parts.Panel("Busiest services in 24 hours", busiest),
            },
        });
        if (traffic is not null) ShowServices(store);
        incidentsLoad.Show("incidents", [store.Incidents], () => "Ready", () => incidents);
        incidents.Show(store.Incidents.Items);
        quotas.Show(
            "quotas",
            [store.Services, store.Backups, store.Members],
            () => (store.Services.Items.Count, UsedMemory(store), store.Backups.Items.Sum(backup => backup.Size), store.Members.Items.Count),
            () => Figures.Quotas(store.Services.Items.Count, UsedMemory(store), store.Backups.Items.Sum(backup => backup.Size), store.Members.Items.Count));
        regions.Show("services", [store.Services], () => store.Services.Data, () => Figures.Regions(store.Services.Items));
        Deployment[] newest = [.. store.Deployments.Items.OrderByDescending(own => own.StartedAt).Take(10)];
        deployments.Show("deployments", [store.Deployments], () => ServiceParts.Key(store, newest), () => ServiceParts.Deployments(session, newest, hasService: true));
    }

    static int UsedMemory(Store store) => store.Services.Items.Sum(service => service.Instances * service.Memory);

    void ShowServices(Store store)
    {
        var numbers = KeyFigures.Create(store.Services.Items, store.Deployments.Items);
        figures.Show((numbers.Requests.Value, numbers.ErrorRate.Value, numbers.Availability.Value, numbers.Deployments.Value), () => Figures.Cards(numbers));
        busiest.Show(store.Services.Data, () => Figures.Busiest(session, store.Services.Items));
        if (!ReferenceEquals(shown, store.Services.Data)) traffic!.Show(Traffic.SumHours(store.Services.Items));
        shown = store.Services.Data;
    }
}
