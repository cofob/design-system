using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>One deployment with its steps and their output.</summary>
sealed partial class DeploymentTab : ServiceTab
{
    readonly Session session;
    readonly string serviceId;
    readonly int version;
    readonly LoadView load = new(), facts = new(), result = new();
    readonly CfStepper steps = new();
    readonly CfTerminalCodeBlock output = new() { Label = "Output" };
    readonly Button cancel;
    readonly CfSplit split;

    public DeploymentTab(Session session, string serviceId, int version)
    {
        (this.session, this.serviceId, this.version) = (session, serviceId, version);
        AutomationProperties.SetName(steps, "Steps of the deployment");
        cancel = Parts.Button("Cancel deployment", Cancel, CfVariant.Secondary);
        cancel.HorizontalAlignment = HorizontalAlignment.Stretch;
        var side = new CfCard { Content = new StackPanel { Gap = CfGap.Md, Children = { facts, cancel } } };
        CfSplit.SetIsSide(side, true);
        split = new() { SideWidth = 256, Children = { new StackPanel { Gap = CfGap.Lg, Children = { steps, result, output } }, side } };
        Content = load;
    }

    Store Store => session.Store;

    Deployment? Found => Store.Deployments.Items.FirstOrDefault(own => own.ServiceId == serviceId && own.Version == version);

    internal override void Update(Service service)
    {
        load.Show("deployment", [Store.Deployments], () => Found is null, () => Found is null
            ? new CfEmptyState { Title = $"No deployment with the number {version}" }
            : split);
        if (Found is not { } deployment) return;
        facts.Show((deployment.Status, deployment.FinishedAt, ServiceParts.NameOf(Store, deployment.MemberId)), () => Facts(deployment));
        cancel.Visibility = deployment.Status == DeploymentStatus.Running ? Visibility.Visible : Visibility.Collapsed;
        ShowSteps(deployment);
        result.Show((deployment.Status, service.Version), () => Result(service, deployment));
    }

    CfDescriptionList Facts(Deployment deployment)
    {
        var list = new CfDescriptionList();
        Add("Status", Status.Of(deployment).Create());
        Add("Change", deployment.Message);
        Add("Commit", deployment.Commit);
        Add("Member", ServiceParts.NameOf(Store, deployment.MemberId));
        Add("Started", Format.AgoText(deployment.StartedAt));
        if (deployment.FinishedAt is { } end) Add("Duration", Format.Duration(end - deployment.StartedAt));
        return list;

        void Add(string term, object value) => list.Children.Add(new CfDescription { Term = term, Content = value });
    }

    void ShowSteps(Deployment deployment)
    {
        if (steps.Children.Count != deployment.Steps.Count)
        {
            steps.Children.Clear();
            foreach (var step in deployment.Steps) steps.Children.Add(new CfStep { Content = step.Label });
        }
        for (var index = 0; index < deployment.Steps.Count; index++)
        {
            ((CfStep)steps.Children[index]).HasError = deployment.Status == DeploymentStatus.Failed && index == deployment.Step;
        }
        steps.CurrentIndex = deployment.Status == DeploymentStatus.Succeeded ? deployment.Steps.Count : deployment.Step;
        CfTerminalEntry[] entries = [.. deployment.Steps.Take(deployment.Step + 1).Select(step => new CfTerminalEntry(step.Command, string.Join('\n', step.Output)))];
        if (output.Entries?.SequenceEqual(entries) != true) output.Entries = entries;
    }

    UIElement Result(Service service, Deployment deployment)
    {
        var step = deployment.Steps[deployment.Step];
        return deployment.Status switch
        {
            DeploymentStatus.Failed => new InfoBar
            {
                Title = $"{step.Label} failed",
                Message = $"{step.Output[0]}. Version {service.Version} did not change.",
                Severity = InfoBarSeverity.Error,
                IsClosable = false,
                IsOpen = true,
                Content = Parts.Link(session, "Open the variables", $"/services/{serviceId}/variables"),
            },
            DeploymentStatus.Canceled => new InfoBar { Title = $"Canceled during the step {step.Label}", IsClosable = false, IsOpen = true },
            _ => new StackPanel(),
        };
    }

    async void Cancel()
    {
        cancel.IsLoading = true;
        try
        {
            if (Found is { } deployment) await Store.CancelDeployment(deployment.Id);
        }
        catch (ApiError error)
        {
            session.Toasts.Show("The deployment continues", error.Message, CfTone.Danger);
        }
        cancel.IsLoading = false;
    }
}
