using Cofob.DesignSystem;

namespace Cofob.Admin.UI;

/// <summary>The text and the color of a state.</summary>
public sealed record Status(string Text, CfTone Tone, bool IsRunning = false)
{
    /// <summary>The state of a service. A running deployment and a running restore come first.</summary>
    internal static Status Of(Store store, Service service)
    {
        if (store.Deployments.Items.Any(own => own.ServiceId == service.Id && own.Status == DeploymentStatus.Running)) return new("Deploying", CfTone.Info, true);
        if (store.Backups.Items.Any(backup => backup.Restore?.TargetId == service.Id)) return new("Restoring", CfTone.Info, true);
        return new($"{service.Status}", service.Status switch
        {
            ServiceStatus.Running => CfTone.Success,
            ServiceStatus.Failed => CfTone.Danger,
            _ => CfTone.Default,
        });
    }

    internal static Status Of(Deployment deployment) => new($"{deployment.Status}", deployment.Status switch
    {
        DeploymentStatus.Running => CfTone.Info,
        DeploymentStatus.Succeeded => CfTone.Success,
        DeploymentStatus.Failed => CfTone.Danger,
        _ => CfTone.Default,
    }, deployment.Status == DeploymentStatus.Running);

    internal CfStatusIndicator Create() => new() { Content = Text, Tone = Tone, IsAnimated = IsRunning };
}
