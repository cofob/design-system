using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>What each role can do, as a table with checkboxes.</summary>
sealed partial class AccessPage : PageView
{
    readonly Session session;
    readonly LoadView main = new(), members = new();
    readonly Dictionary<(Role, Permission), CheckBox> boxes = [];
    readonly Dictionary<Role, CfTableColumn> columns = [];

    public AccessPage(Session session)
    {
        this.session = session;
        Content = new PageLayout { Title = "Access", Body = main, Side = members };
    }

    Store Store => session.Store;

    internal override string Title => "Access";

    internal override void Reload() => _ = Store.Access.Load();

    internal override void Update()
    {
        main.Show("access table", [Store.Access], () => "Ready", Table);
        members.Show("members", [Store.Members], () => Store.Members.Data, () => RoleParts.Members(Store.Members.Items));
        if (Store.Access.Data is not { } access) return;
        foreach (var ((role, permission), box) in boxes) box.IsChecked = access.Allows(role, permission);
        foreach (var (role, column) in columns) column.Header = $"{role} ({Store.Members.Items.Count(member => member.Role == role)})";
    }

    CfTable Table()
    {
        var table = new CfTable { MinTableWidth = 704, VerticalContentAlignment = VerticalAlignment.Center };
        AutomationProperties.SetName(table, "Access of each role");
        table.Columns.Add(new() { Header = "Action", IsRowHeader = true, Width = new(2, GridUnitType.Star), Cell = item => Label((Permission)item) });
        foreach (var role in Enum.GetValues<Role>())
        {
            table.Columns.Add(columns[role] = new() { Header = $"{role}", Key = $"{role}", Cell = item => Box(role, (Permission)item) });
        }
        table.ItemsSource = Enum.GetValues<Permission>().Cast<object>().ToArray();
        return table;
    }

    static StackPanel Label(Permission permission)
    {
        var (label, description) = permission.Text();
        return new()
        {
            Children =
            {
                new TextBlock { Text = label, Style = (Style)Application.Current.Resources["CfTableRowHeaderStyle"] },
                Parts.Text(description, CfTone.Muted),
            },
        };
    }

    /// <summary>An owner always has all rights, so nobody can lock the team out.</summary>
    CheckBox Box(Role role, Permission permission)
    {
        var box = new CheckBox { IsChecked = Store.Access.Data!.Allows(role, permission), IsEnabled = role != Role.Owner, MinWidth = 0 };
        AutomationProperties.SetName(box, $"{permission.Text().Label}: {role}");
        box.Click += (_, _) => _ = Store.ChangeAccess(Store.Access.Data!.With(role, permission, box.IsChecked == true));
        return boxes[(role, permission)] = box;
    }
}
