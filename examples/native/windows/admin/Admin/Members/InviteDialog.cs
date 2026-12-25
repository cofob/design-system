using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

static class InviteDialog
{
    public static async Task Open(Session session)
    {
        // The name of the field is the name of the error from the server.
        var emails = new CfTagsInput
        {
            Name = nameof(Invitation.Emails),
            Header = "Email addresses",
            Description = "Press Enter after each address.",
            Max = 10,
            Validate = email => Validation.IsEmail(email) ? null : $"{email} is not an email address.",
        };
        var role = new RadioButtons { Header = "Role" };
        (Role Role, string Description)[] roles =
            [(Role.Admin, "Everything without billing"), (Role.Developer, "Deploys, variables, and backups"), (Role.Viewer, "Reads only")];
        foreach (var (value, description) in roles)
        {
            var option = new RadioButton { Content = $"{value}" };
            Cf.SetDescription(option, description);
            role.Items.Add(option);
        }
        role.SelectedIndex = 1;
        var services = new CfCombobox { Header = "Services", Description = "Without a selection, the members can open all services.", IsMultiple = true };
        foreach (var service in session.Store.Services.Items.OrderBy(service => service.Id, StringComparer.Ordinal))
        {
            services.Options.Add(new() { Value = service.Id, Label = service.Id, Description = service.Description });
        }
        var form = new CfForm { RequiredMessage = "Enter an email address.", Children = { emails, role, services } };
        Cf.SetIsRequired(emails, true);
        await session.ShowForm(
            new() { Title = "Invite members", Size = CfSize.Md },
            "Send",
            "The invitations were not sent",
            form,
            () => session.Store.Invite(new(emails.Values.ToArray(), roles[role.SelectedIndex].Role, services.SelectedValues.ToArray())));
    }
}
