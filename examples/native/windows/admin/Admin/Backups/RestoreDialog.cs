using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

static class RestoreDialog
{
    public static async Task Open(Session session, Backup backup)
    {
        var target = new CfCombobox { Header = "Restore to" };
        var services = session.Store.Services.Items.Where(service => service.Type == ServiceType.Web).OrderBy(service => service.Id, StringComparer.Ordinal);
        foreach (var service in services) target.Options.Add(new() { Value = service.Id, Label = service.Id, Description = $"{service.Region}" });
        // The service of the backup is the first choice, if it still exists.
        if (target.Options.Any(option => option.Value == backup.ServiceId)) target.SelectedValue = backup.ServiceId;
        var warning = new InfoBar { Message = "The service stops during the restore.", Severity = InfoBarSeverity.Warning, IsClosable = false };
        var dialog = new ContentDialog
        {
            Title = $"Restore the backup of {backup.ServiceId}",
            Description = $"{Format.DateAndTime(backup.CreatedAt)}, {Format.Bytes(backup.Size)}",
            PrimaryButtonStyle = (Style)Application.Current.Resources["CfButtonDangerMdStyle"],
            Size = CfSize.Md,
        };
        target.SelectionChanged += (_, _) => Warn();
        Warn();
        await session.ShowForm(
            dialog, "Restore", "The restore did not start", new() { Children = { target, warning } }, () => session.Store.StartRestore(backup.Id, target.SelectedValue));

        void Warn()
        {
            var hasTarget = target.SelectedValue.Length > 0;
            warning.Title = $"All data of {target.SelectedValue} is replaced";
            warning.IsOpen = hasTarget;
            warning.Visibility = hasTarget ? Visibility.Visible : Visibility.Collapsed;
            dialog.IsPrimaryButtonEnabled = hasTarget;
        }
    }
}
