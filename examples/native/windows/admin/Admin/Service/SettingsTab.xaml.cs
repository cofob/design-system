using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The settings of a service. The names of the fields are the names of the errors from the server.</summary>
sealed partial class SettingsTab : ServiceTab
{
    readonly Session session;
    readonly string id;

    public SettingsTab(Session session, Service service)
    {
        (this.session, id) = (session, service.Id);
        InitializeComponent();
        Description.Text = service.Description;
        Branch.Text = service.Branch;
        HealthPath.Text = service.HealthPath;
        Instances.Value = service.Instances;
        foreach (var size in Service.MemorySizes) Memory.Items.Add(Format.Memory(size));
        Memory.SelectedIndex = Math.Max(0, Service.MemorySizes.ToList().IndexOf(service.Memory));
        AutoDeploy.IsOn = service.AutoDeploy;
        DeleteText.Text = $"Deletes {id}, its variables, and all its backups. You cannot undo this action.";
        Form.Action = Save;
    }

    async Task<bool> Save()
    {
        try
        {
            await session.Store.SaveServiceSettings(id, new(
                Description.Text.Trim(),
                Branch.Text.Trim(),
                HealthPath.Text.Trim(),
                double.IsNaN(Instances.Value) ? 1 : (int)Instances.Value,
                Service.MemorySizes[Memory.SelectedIndex],
                AutoDeploy.IsOn));
        }
        catch (ApiError error)
        {
            Form.Errors = error.Fields?.ToDictionary();
            Failure.Message = error.Message;
            ShowFailure(error.Fields is null);
            return false;
        }
        ShowFailure(false);
        session.Toasts.Show("Settings saved", tone: CfTone.Success);
        return true;

        void ShowFailure(bool value)
        {
            Failure.IsOpen = value;
            Failure.Visibility = value ? Visibility.Visible : Visibility.Collapsed;
        }
    }

    /// <summary>The person types the name, because this action has no undo.</summary>
    async void Delete(object sender, RoutedEventArgs args)
    {
        var name = new TextBox { Header = $"Type {id} to continue", IsSpellCheckEnabled = false };
        var dialog = new ContentDialog
        {
            Title = $"Delete {id} and its backups?",
            Description = "You cannot undo this action.",
            PrimaryButtonStyle = (Style)Application.Current.Resources["CfButtonDangerMdStyle"],
            IsPrimaryButtonEnabled = false,
            Size = CfSize.Md,
        };
        name.TextChanged += (_, _) => dialog.IsPrimaryButtonEnabled = name.Text.Trim() == id;
        var isDeleted = false;
        await session.ShowForm(dialog, "Delete", "The service was not deleted", new() { Children = { name } }, async () =>
        {
            await session.Store.DeleteServiceWithBackups(id);
            isDeleted = true;
        });
        if (isDeleted) session.Navigator.Go("/services");
    }
}
