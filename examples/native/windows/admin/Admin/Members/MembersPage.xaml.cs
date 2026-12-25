using System.Collections.ObjectModel;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The members and the invitations.</summary>
sealed partial class MembersPage : PageView
{
    readonly Session session;
    readonly ObservableCollection<MemberRow> rows = [];
    readonly LoadView rights = new();
    bool isUpdating, hasDialog;

    public MembersPage(Session session)
    {
        this.session = session;
        InitializeComponent();
        isUpdating = true;
        Parts.Fill<Role>(RoleBox, "All roles");
        isUpdating = false;
        Table.ItemsSource = rows;
        Table.Empty = new CfEmptyState { Title = "No members match the filters" };
        Layout.Side = rights;
    }

    Store Store => session.Store;

    Location Location => session.Navigator.Location;

    internal override string Title => "Members";

    internal override void Reload() => _ = Store.Members.Load();

    internal override bool FocusSearch() => Search.Focus(FocusState.Keyboard);

    internal override void Update()
    {
        if (Location.Path != "/members") return;
        Store.Members.LoadOnce();
        Store.Services.LoadOnce();
        isUpdating = true;
        if (Search.Text != Location["q"]) Search.Text = Location["q"];
        Parts.Select(RoleBox, Location["role"]);
        Failure.Show("members", Store.Members, Table);
        var text = Location["q"].Trim();
        Member[] found =
        [
            .. Store.Members.Items
                .Where(member => $"{member.Name} {member.Email}".Contains(text, StringComparison.OrdinalIgnoreCase) && Location["role"] is var role && (role.Length == 0 || role == $"{member.Role}"))
                .OrderBy(member => member.IsInvited).ThenBy(member => member.Name, StringComparer.CurrentCultureIgnoreCase),
        ];
        Rows.Show(rows, found, id => new(id), (row, member) => row.Show(member));
        isUpdating = false;
        rights.Show("rights", [Store.Access], () => Store.Access.Data, () => RoleParts.Rights(Store.Access.Data!));
        if (Location["dialog"] == "invite" && !hasDialog) OpenDialog();
    }

    void Filter(object sender, object args)
    {
        if (!isUpdating) session.Navigator.SetQuery(("q", Search.Text), ("role", Parts.ValueOf(RoleBox)));
    }

    void ChangeRole(object sender, SelectionChangedEventArgs args)
    {
        // The box also reports the role that the row gives it.
        if (sender is not ComboBox { DataContext: MemberRow row, SelectedIndex: >= 0 and var index } || index == row.Role) return;
        _ = Store.UpdateMember(row.Member with { Role = (Role)index });
    }

    void Remove(object sender, RoutedEventArgs args)
    {
        if (Store.Members.Find((string)((FrameworkElement)sender).Tag) is { } member) _ = Store.RemoveMember(member);
    }

    void Invite(object sender, RoutedEventArgs args) => session.Navigator.SetQuery(("dialog", "invite"));

    async void OpenDialog()
    {
        hasDialog = true;
        await InviteDialog.Open(session);
        hasDialog = false;
        session.Navigator.SetQuery(("dialog", ""));
    }
}
