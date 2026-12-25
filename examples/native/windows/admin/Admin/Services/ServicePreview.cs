using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The service of a row, beside the table.</summary>
sealed partial class ServicePreview(Session session) : ContentControl
{
    readonly LoadView head = new(), details = new(), deployments = new();
    Service? shown;
    TrafficView? traffic;

    public void Show(Service service)
    {
        var store = session.Store;
        if (shown?.Id != service.Id)
        {
            IsTabStop = false;
            traffic = new(service.Hours);
            Content = new StackPanel
            {
                Gap = CfGap.Md,
                Children =
                {
                    Parts.Panel(service.Id, new StackPanel { Gap = CfGap.Md, Children = { head, traffic } }, Parts.Link(session, "Open", $"/services/{service.Id}")),
                    details,
                    Parts.Panel("Recent deployments", deployments),
                },
            };
        }
        else if (!ReferenceEquals(shown.Hours, service.Hours)) traffic!.Show(service.Hours);
        shown = service;
        var status = Status.Of(store, service);
        head.Show(status, status.Create);
        details.Show(service, () => ServiceParts.Details(session, service));
        Deployment[] newest = [.. store.Deployments.Items.Where(own => own.ServiceId == service.Id).OrderByDescending(own => own.StartedAt).Take(8)];
        deployments.Show("deployments", [store.Deployments], () => ServiceParts.Key(store, newest), () => ServiceParts.Deployments(session, newest));
    }
}
