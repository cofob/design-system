using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

static class AddServiceDialog
{
    public static async Task Open(Session session)
    {
        // The names of the fields are the names of the errors from the server.
        var name = new TextBox { Name = nameof(NewService.Id), Header = "Name", Description = "It is a part of the address and does not change.", IsRequired = true };
        var repository = new TextBox { Name = nameof(NewService.Repository), Header = "Repository", PlaceholderText = "git.example.com/platform/shop", IsRequired = true };
        var type = new RadioButtons { Name = nameof(NewService.Type), Header = "Type" };
        (string Text, string Description)[] types =
            [("Web", "Answers HTTP requests"), ("Worker", "Runs all the time without an address"), ("Cron", "Starts at given times and ends")];
        foreach (var (text, description) in types)
        {
            var option = new RadioButton { Content = text };
            Cf.SetDescription(option, description);
            type.Items.Add(option);
        }
        type.SelectedIndex = 0;
        var region = new ComboBox { Name = nameof(NewService.Region), Header = "Region", HorizontalAlignment = HorizontalAlignment.Stretch };
        foreach (var value in Enum.GetValues<Region>()) region.Items.Add($"{value}");
        region.SelectedIndex = 0;
        var id = "";
        await session.ShowForm(new() { Title = "Add service", Size = CfSize.Md }, "Add", "The service was not added", new() { Children = { name, repository, type, region } }, async () =>
        {
            var input = new NewService(name.Text.Trim(), repository.Text.Trim(), (ServiceType)type.SelectedIndex, (Region)region.SelectedIndex);
            await session.Store.CreateService(input);
            id = input.Id;
        });
        if (id.Length > 0) session.Navigator.Go($"/services/{id}");
    }
}
