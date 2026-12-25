using System.Collections.ObjectModel;
using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.Admin.UI;

/// <summary>
/// The table of the services. The filters, the order, and the page are in the address, so Back returns to them. In a wide window, the
/// service of a row is beside the table.
/// </summary>
sealed partial class ServicesPage : PageView
{
    readonly Session session;
    readonly ObservableCollection<ServiceRow> rows = [];
    readonly ServicePreview preview;

    /// <summary>All columns. The table has only the visible ones.</summary>
    readonly CfTableColumn[] columns;
    bool isUpdating, hasDialog;

    public ServicesPage(Session session)
    {
        this.session = session;
        InitializeComponent();
        preview = new(session);
        columns = [.. Table.Columns];
        isUpdating = true;
        Parts.Fill<ServiceStatus>(StatusBox, "All statuses");
        Parts.Fill<ServiceType>(TypeBox, "All types");
        Parts.Fill<Region>(RegionBox, "All regions");
        foreach (var column in Enum.GetValues<ServiceColumn>())
        {
            ColumnBoxes.Children.Add(new CheckBox { Content = $"{column}", IsChecked = session.Store.Settings.ServiceColumns.Contains(column) });
        }
        isUpdating = false;
        Table.ItemsSource = rows;
        Table.Empty = Empty;
        ShowColumns();
    }

    LoadView Empty { get; } = new();

    Store Store => session.Store;

    Location Location => session.Navigator.Location;

    internal override string Title => "Services";

    internal override void Reload() => _ = Store.Services.Load();

    internal override bool FocusSearch() => Search.Focus(FocusState.Keyboard);

    internal override void Update()
    {
        if (Location.Path != "/services") return;
        Store.Services.LoadOnce();
        Store.Deployments.LoadOnce();
        Store.Backups.LoadOnce();
        isUpdating = true;
        if (Search.Text != Location["q"]) Search.Text = Location["q"];
        Parts.Select(StatusBox, Location["status"]);
        Parts.Select(TypeBox, Location["type"]);
        Parts.Select(RegionBox, Location["region"]);
        var (column, isDescending) = ServiceFilter.ReadSort(Location);
        Table.Sort = new(column, isDescending);
        isUpdating = false;

        var services = Store.Services;
        Refresh.IsLoading = services.IsLoading && services.HasData;
        Failure.Show("services", services, Table);
        Table.LoadingRows = ServiceFilter.PageSize;
        var found = ServiceFilter.Select(services.Items, Location);
        var page = PageOf<Service>.Create(found, Location["page"], ServiceFilter.PageSize);
        // A filter hides rows. The actions must not change rows that nobody sees.
        Rows.Show(rows, page.Items, id => new(id), (row, service) => row.Show(service, Status.Of(Store, service), Location["q"].Trim()));
        if (found.Count == 0) Empty.Show(services.Items.Count == 0, () => NoRows(services.Items.Count == 0));
        Count.Text = services.HasData ? Texts.Services(found.Count) : services.Error is null ? "Loading" : "";
        (Pages.TotalPages, Pages.Page) = (page.Count, page.Page);
        Pages.Visibility = page.Count > 1 ? Visibility.Visible : Visibility.Collapsed;
        ShowSelection(null, EventArgs.Empty);
        ShowPreview();
        if (Location["dialog"] == "add" && !hasDialog) OpenDialog();
    }

    // ---- The filters ----

    void Filter(object sender, object args)
    {
        if (isUpdating) return;
        (string, string)[] values =
            [("q", Search.Text), ("status", Parts.ValueOf(StatusBox)), ("type", Parts.ValueOf(TypeBox)), ("region", Parts.ValueOf(RegionBox))];
        // The search field reports a text from the address later. It must not go to the first page.
        if (Location.With(values).ToString() != Location.ToString()) session.Navigator.SetQuery([.. values, ("page", "")]);
    }

    void ClearFilters() => session.Navigator.SetQuery(("q", ""), ("status", ""), ("type", ""), ("region", ""), ("page", ""));

    void Sort(object? sender, CfTableSort sort) => session.Navigator.SetQuery(("sort", ServiceFilter.WriteSort(sort.Key, sort.IsDescending)), ("page", ""));

    void GoToPage(object? sender, EventArgs args) =>
        session.Navigator.SetQuery(("page", Pages.Page > 1 ? Pages.Page.ToString(CultureInfo.InvariantCulture) : ""));

    CfEmptyState NoRows(bool hasNoServices) => hasNoServices
        ? new() { Title = "No services", Action = Parts.Button("Add service", OpenAdd) }
        : new() { Title = "No services match the filters", Action = Parts.Button("Clear filters", ClearFilters, CfVariant.Secondary) };

    // ---- The columns ----

    void ChooseColumns(object? sender, EventArgs args)
    {
        if (isUpdating) return;
        Store.Change(settings => settings with { ServiceColumns = ColumnBoxes.SelectedValues.Select(Enum.Parse<ServiceColumn>).Order().ToArray() });
        ShowColumns();
    }

    void ShowColumns()
    {
        var visible = Store.Settings.ServiceColumns;
        CfTableColumn[] next = [.. columns.Where(column => !Enum.TryParse<ServiceColumn>(column.Header, out var own) || visible.Contains(own))];
        foreach (var column in Table.Columns.Except(next).ToArray()) Table.Columns.Remove(column);
        for (var index = 0; index < next.Length; index++) if (index == Table.Columns.Count || Table.Columns[index] != next[index]) Table.Columns.Insert(index, next[index]);
        Table.MinTableWidth = 440 + visible.Count * 112;
    }

    // ---- The selected rows ----

    string[] Selected => [.. Table.SelectedItems.Cast<ServiceRow>().Select(row => row.Id)];

    void ShowSelection(object? sender, EventArgs args)
    {
        var count = Table.SelectedItems.Count;
        SelectedCount.Text = $"{count} selected";
        Bulk.Visibility = count > 0 ? Visibility.Visible : Visibility.Collapsed;
        Count.Visibility = count > 0 ? Visibility.Collapsed : Visibility.Visible;
    }

    void ClearSelection(object sender, RoutedEventArgs args) => ClearSelection();

    /// <summary>The buttons for the rows go away, so the focus moves to the table.</summary>
    void ClearSelection()
    {
        Table.SelectedItems.Clear();
        Table.Focus(FocusState.Programmatic);
    }

    void StartSelected(object sender, RoutedEventArgs args) => _ = Store.SetServicesRunning(Selected, true);

    async void StopSelected(object sender, RoutedEventArgs args)
    {
        var ids = Selected;
        if (await session.Ask($"Stop {Texts.Services(ids.Length)}?", $"{string.Join(", ", ids)}: no requests and no jobs until the next start.", "Stop"))
        {
            await Store.SetServicesRunning(ids, false);
        }
    }

    void RestartSelected(object sender, RoutedEventArgs args) => Store.RestartServices(Selected);

    void DeleteSelected(object sender, RoutedEventArgs args)
    {
        var ids = Selected;
        ClearSelection();
        _ = Store.DeleteServices(ids);
    }

    // ---- A row ----

    void Open(object sender, RoutedEventArgs args)
    {
        var id = (string)((FrameworkElement)sender).Tag;
        if (Layout.IsWide) session.Navigator.SetQuery(("preview", id));
        else session.Navigator.Go($"/services/{id}");
    }

    void OpenMenu(object sender, RoutedEventArgs args)
    {
        var button = (Button)sender;
        if (Store.Services.Find((string)button.Tag) is not { } service) return;
        ServiceParts.Menu(session, service).ShowAt(button, new FlyoutShowOptions { Placement = FlyoutPlacementMode.BottomEdgeAlignedRight });
    }

    void ShowWide(object? sender, EventArgs args) => ShowPreview();

    void ShowPreview()
    {
        var row = Layout.IsWide ? rows.FirstOrDefault(own => own.Id == Location["preview"]) ?? rows.FirstOrDefault() : null;
        Table.CurrentItem = row;
        if (row is not null) preview.Show(row.Service);
        if ((Layout.Side is null) != (row is null)) Layout.Side = row is null ? null : preview;
    }

    // ---- Add ----

    void LoadAgain(object sender, RoutedEventArgs args) => Reload();

    void AddService(object sender, RoutedEventArgs args) => OpenAdd();

    void OpenAdd() => session.Navigator.SetQuery(("dialog", "add"));

    async void OpenDialog()
    {
        hasDialog = true;
        await AddServiceDialog.Open(session);
        hasDialog = false;
        session.Navigator.SetQuery(("dialog", ""));
    }
}
