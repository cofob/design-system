using System.Collections.ObjectModel;
using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Admin.UI;

/// <summary>The backups of all services, also of the deleted ones.</summary>
sealed partial class BackupsPage : PageView
{
    const int pageSize = 12;

    readonly Session session;
    readonly ObservableCollection<BackupRow> rows = [];
    readonly LoadView storage = new();
    readonly ImportDrawer import;
    bool isUpdating, hasDialog;

    public BackupsPage(Session session)
    {
        this.session = session;
        InitializeComponent();
        import = new(session);
        isUpdating = true;
        Parts.Fill<BackupKind>(KindBox, "All kinds");
        isUpdating = false;
        Table.ItemsSource = rows;
        Table.Empty = new CfEmptyState { Title = "No backups match the filters" };
    }

    Store Store => session.Store;

    Location Location => session.Navigator.Location;

    internal override string Title => "Backups";

    internal override void Reload() => _ = Store.Backups.Load();

    internal override bool FocusSearch() => ServiceBox.Focus(FocusState.Keyboard);

    internal override void Update()
    {
        if (Location.Path != "/backups") return;
        Store.Backups.LoadOnce();
        Store.Services.LoadOnce();
        var (backups, services) = (Store.Backups, Store.Services);
        isUpdating = true;
        string[] names = [.. backups.Items.Select(backup => backup.ServiceId).Concat(services.Items.Select(service => service.Id)).Distinct().Order(StringComparer.Ordinal)];
        if (!ServiceBox.Options.Select(option => option.Value).SequenceEqual(names))
        {
            ServiceBox.Options.Clear();
            foreach (var name in names) ServiceBox.Options.Add(Parts.Option(name));
        }
        if (ServiceBox.SelectedValue != Location["service"]) ServiceBox.SelectedValue = Location["service"];
        Parts.Select(KindBox, Location["kind"]);
        isUpdating = false;

        Failure.Show("backups", backups, Table);
        Backup[] found =
        [
            .. backups.Items.Where(backup => Matches("service", backup.ServiceId) && Matches("kind", $"{backup.Kind}")).OrderByDescending(backup => backup.CreatedAt),
        ];
        var page = PageOf<Backup>.Create(found, Location["page"], pageSize);
        Rows.Show(rows, page.Items, id => new(id), (row, backup) => row.Show(backup, !services.HasData || services.Find(backup.ServiceId) is not null));
        Count.Text = backups.HasData ? $"{Texts.Backups(found.Length)}, {Format.Bytes(found.Sum(backup => backup.Size))}" : backups.Error is null ? "Loading" : "";
        (Pages.TotalPages, Pages.Page) = (page.Count, page.Page);
        Pages.Visibility = page.Count > 1 ? Visibility.Visible : Visibility.Collapsed;
        if (backups.Items.Count > 0)
        {
            storage.Show(string.Join(' ', backups.Items.Select(backup => backup.Id)), () => BackupStorage.Create(backups.Items));
            Layout.Side ??= storage;
        }
        import.Update();
        if (Location["dialog"] == "import" && !hasDialog) OpenDialog();

        bool Matches(string name, string value) => Location[name] is var wanted && (wanted.Length == 0 || wanted == value);
    }

    void Filter(object? sender, object args)
    {
        if (!isUpdating) session.Navigator.SetQuery(("service", ServiceBox.SelectedValue), ("kind", Parts.ValueOf(KindBox)), ("page", ""));
    }

    void GoToPage(object? sender, EventArgs args) =>
        session.Navigator.SetQuery(("page", Pages.Page > 1 ? Pages.Page.ToString(CultureInfo.InvariantCulture) : ""));

    static BackupRow RowOf(object sender) => (BackupRow)((FrameworkElement)sender).DataContext;

    void Open(object sender, RoutedEventArgs args) => session.Navigator.Go($"/services/{RowOf(sender).ServiceId}");

    async void Restore(object sender, RoutedEventArgs args)
    {
        if (Store.Backups.Find(RowOf(sender).Id) is { } backup) await RestoreDialog.Open(session, backup);
    }

    void Delete(object sender, RoutedEventArgs args)
    {
        if (Store.Backups.Find(RowOf(sender).Id) is { } backup) _ = Store.DeleteBackup(backup);
    }

    void Import(object sender, RoutedEventArgs args) => session.Navigator.SetQuery(("dialog", "import"));

    async void OpenDialog()
    {
        hasDialog = true;
        await import.Open();
        hasDialog = false;
        session.Navigator.SetQuery(("dialog", ""));
    }
}
