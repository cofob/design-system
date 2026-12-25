using System.Collections;
using System.Collections.ObjectModel;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>
/// Rows with columns. The rows are in a ListView, so a table with a limited height creates only the rows on the screen. The
/// name comes from AutomationProperties.Name or from <see cref="Caption"/>.
/// </summary>
[ContentProperty(Name = nameof(Columns))]
public sealed partial class CfTable : Control
{
    static DependencyProperty Register(string name, Type type, object? value, Action<CfTable> changed) =>
        DependencyProperty.Register(name, type, typeof(CfTable), new(value, (target, _) => changed((CfTable)target)));

    /// <summary>The items. A list with change notifications updates the table.</summary>
    public static readonly DependencyProperty ItemsSourceProperty = Register(nameof(ItemsSource), typeof(object), null, table => table.ShowItems());

    /// <summary>The sorted column.</summary>
    public static readonly DependencyProperty SortProperty = Register(nameof(Sort), typeof(object), null, table =>
    {
        table.header.Update();
        table.ShowItems();
    });

    /// <summary>A title over the header.</summary>
    public static readonly DependencyProperty CaptionProperty = Register(nameof(Caption), typeof(string), "", table => table.Update());

    /// <summary>Every second row has another background.</summary>
    public static readonly DependencyProperty IsStripedProperty = Register(nameof(IsStriped), typeof(bool), true, table =>
    {
        table.BuildLoading();
        table.Refresh();
    });

    /// <summary>The header has a weak background.</summary>
    public static readonly DependencyProperty IsHeaderMutedProperty = Register(nameof(IsHeaderMuted), typeof(bool), false, table => table.Update());

    /// <summary>In a smaller space the table scrolls to the side.</summary>
    public static readonly DependencyProperty MinTableWidthProperty = Register(nameof(MinTableWidth), typeof(double), 0d, table => table.InvalidateColumns());

    /// <summary>Multiple shows a checkbox in each row, and one in the header for all rows.</summary>
    public static readonly DependencyProperty SelectionModeProperty = Register(nameof(SelectionMode), typeof(ListViewSelectionMode), ListViewSelectionMode.None, table => table.BuildColumns());

    /// <summary>The name of the checkbox for all rows.</summary>
    public static readonly DependencyProperty SelectAllLabelProperty = Register(nameof(SelectAllLabel), typeof(string), "Select all rows", table => table.header.Update());

    /// <summary>The row of the object that the page shows, for example the open service.</summary>
    public static readonly DependencyProperty CurrentItemProperty = Register(nameof(CurrentItem), typeof(object), null, table => table.Refresh());

    /// <summary>Shows gray lines in place of the rows during the first load.</summary>
    public static readonly DependencyProperty IsLoadingProperty = Register(nameof(IsLoading), typeof(bool), false, table => table.Update());

    /// <summary>The number of rows with gray lines.</summary>
    public static readonly DependencyProperty LoadingRowsProperty = Register(nameof(LoadingRows), typeof(int), 3, table => table.BuildLoading());

    /// <summary>The text for assistive technology during the first load.</summary>
    public static readonly DependencyProperty LoadingLabelProperty = Register(nameof(LoadingLabel), typeof(string), "Loading", table => table.Update());

    /// <summary>A text or an element in a table without rows.</summary>
    public static readonly DependencyProperty EmptyProperty = Register(nameof(Empty), typeof(object), null, table => table.Update());

    /// <summary>A person can change the width of the columns with the pointer and the arrow keys.</summary>
    public static readonly DependencyProperty CanResizeColumnsProperty = Register(nameof(CanResizeColumns), typeof(bool), false, table => table.BuildColumns());

    readonly CfTableList list;
    readonly CfTableHeader header;
    readonly StackPanel loading = new();
    readonly TranslateTransform shift = new();
    double viewport = double.NaN;
    double[] automatic = [];
    bool isRefreshing;
    bool isSelecting;

    /// <summary>Creates the table.</summary>
    public CfTable()
    {
        DefaultStyleKey = typeof(CfTable);
        header = new(this) { RenderTransform = shift };
        list = new(this);
        Columns.CollectionChanged += (_, _) => BuildColumns();
        list.Items.VectorChanged += (_, _) =>
        {
            Update();
            Refresh();
        };
        list.SelectionChanged += OnSelectionChanged;
        list.ItemClick += (_, args) => ItemClick?.Invoke(this, args.ClickedItem);
        RegisterPropertyChangedCallback(AutomationProperties.NameProperty, (_, _) => Update());
        RegisterPropertyChangedCallback(VerticalContentAlignmentProperty, (_, _) => Refresh());
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public object? ItemsSource { get => GetValue(ItemsSourceProperty); set => SetValue(ItemsSourceProperty, value); }
    public CfTableSort? Sort { get => (CfTableSort?)GetValue(SortProperty); set => SetValue(SortProperty, value); }
    public string Caption { get => (string)GetValue(CaptionProperty); set => SetValue(CaptionProperty, value); }
    public bool IsStriped { get => (bool)GetValue(IsStripedProperty); set => SetValue(IsStripedProperty, value); }
    public bool IsHeaderMuted { get => (bool)GetValue(IsHeaderMutedProperty); set => SetValue(IsHeaderMutedProperty, value); }
    public double MinTableWidth { get => (double)GetValue(MinTableWidthProperty); set => SetValue(MinTableWidthProperty, value); }
    public ListViewSelectionMode SelectionMode { get => (ListViewSelectionMode)GetValue(SelectionModeProperty); set => SetValue(SelectionModeProperty, value); }
    public string SelectAllLabel { get => (string)GetValue(SelectAllLabelProperty); set => SetValue(SelectAllLabelProperty, value); }
    public object? CurrentItem { get => GetValue(CurrentItemProperty); set => SetValue(CurrentItemProperty, value); }
    public bool IsLoading { get => (bool)GetValue(IsLoadingProperty); set => SetValue(IsLoadingProperty, value); }
    public int LoadingRows { get => (int)GetValue(LoadingRowsProperty); set => SetValue(LoadingRowsProperty, value); }
    public string LoadingLabel { get => (string)GetValue(LoadingLabelProperty); set => SetValue(LoadingLabelProperty, value); }
    public object? Empty { get => GetValue(EmptyProperty); set => SetValue(EmptyProperty, value); }
    public bool CanResizeColumns { get => (bool)GetValue(CanResizeColumnsProperty); set => SetValue(CanResizeColumnsProperty, value); }
#pragma warning restore CS1591

    /// <summary>The columns.</summary>
    public ObservableCollection<CfTableColumn> Columns { get; } = [];

    /// <summary>The selected items. Change them only after the table has its items.</summary>
    public IList<object> SelectedItems => list.SelectedItems;

    /// <summary>The selected item.</summary>
    public object? SelectedItem { get => list.SelectedItem; set => list.SelectedItem = value; }

    /// <summary>A person cannot select an item for which this is false.</summary>
    public Func<object, bool>? CanSelect { get; set; }

    /// <summary>A person can press a row, for example to open it. See <see cref="ItemClick"/>.</summary>
    public bool IsItemClickEnabled { get => list.IsItemClickEnabled; set => list.IsItemClickEnabled = value; }

    /// <summary>A person pressed a row, or Enter on it.</summary>
    public event EventHandler<object>? ItemClick;

    /// <summary>The selection changed.</summary>
    public event EventHandler? SelectionChanged;

    /// <summary>A person pressed the header of a column, and <see cref="Sort"/> has the new order.</summary>
    public event EventHandler<CfTableSort>? SortChanged;

    /// <summary>A person changed the width of a column.</summary>
    public event EventHandler<CfTableColumn>? ColumnResized;

    /// <summary>Scrolls to an item.</summary>
    public void ScrollIntoView(object item) => list.ScrollIntoView(item);

    internal ListView List => list;

    internal CfTableHeader Header => header;

    /// <summary>The columns have a checkbox before them.</summary>
    internal bool HasChecks => SelectionMode == ListViewSelectionMode.Multiple;

    /// <summary>The widths of the parts of a row. The checkbox is the first one if there is one.</summary>
    internal double[] Widths { get; private set; } = [];

    internal double TotalWidth => Widths.Sum();

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ((Border)GetTemplateChild("HeaderPlace")).Child = header;
        ((Border)GetTemplateChild("ListPlace")).Child = list;
        ((Border)GetTemplateChild("LoadingPlace")).Child = loading;
        BuildLoading();
        Update();
    }

    internal void OnScroll(double offset) => shift.X = -offset;

    void BuildColumns()
    {
        foreach (var column in Columns)
        {
            column.Changed -= OnColumnChanged;
            column.Changed += OnColumnChanged;
        }
        automatic = new double[Columns.Count];
        list.SelectionMode = SelectionMode;
        header.Build();
        BuildLoading();
        foreach (var row in Rows) row.Build();
        InvalidateColumns();
    }

    void OnColumnChanged()
    {
        header.Update();
        InvalidateColumns();
    }

    IEnumerable<CfTableRow> Rows => (list.ItemsPanelRoot?.Children ?? Enumerable.Empty<UIElement>())
        .OfType<ListViewItem>().Select(item => item.ContentTemplateRoot).OfType<CfTableRow>();

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var width = double.IsInfinity(available.Width) ? 0 : Math.Max(0, available.Width - BorderThickness.Left - BorderThickness.Right);
        if (width != viewport)
        {
            viewport = width;
            InvalidateColumns();
        }
        return base.MeasureOverride(available);
    }

    void InvalidateColumns()
    {
        if (double.IsNaN(viewport)) return;
        Widths = Resolve();
        header.InvalidateMeasure();
        foreach (var row in Rows) row.InvalidateMeasure();
        foreach (var row in loading.Children) row.InvalidateMeasure();
    }

    double[] Resolve()
    {
        var check = HasChecks ? CfResources.Number(this, "CfTableCellPaddingInline") * 2 + 24 : 0;
        // The width for the scrolling is only for the rows.
        var total = Math.Max(viewport, IsEmpty ? 0 : MinTableWidth) - check;
        var widths = Columns.Select((column, index) => Math.Max(column.MinWidth, column.Width switch
        {
            { IsAbsolute: true } width => width.Value,
            { IsAuto: true } => automatic[index],
            _ => 0,
        })).ToArray();
        var stars = Enumerable.Range(0, Columns.Count).Where(index => Columns[index].Width.IsStar).ToList();
        // A column that needs its minimum leaves less space for the others.
        while (stars.Count > 0)
        {
            var free = total - Enumerable.Range(0, widths.Length).Except(stars).Sum(index => widths[index]);
            var unit = free / stars.Sum(index => Columns[index].Width.Value);
            var small = stars.Where(index => Columns[index].Width.Value * unit < Columns[index].MinWidth).ToArray();
            if (small.Length == 0)
            {
                foreach (var index in stars) widths[index] = Columns[index].Width.Value * unit;
                break;
            }
            stars.RemoveAll(index => small.Contains(index));
        }
        // Without a star column the last one takes the rest.
        if (widths.Length > 0) widths[^1] += Math.Max(0, total - widths.Sum());
        return HasChecks ? [check, .. widths] : widths;
    }

    bool IsEmpty => list.Items.Count == 0;

    /// <summary>A cell of an Auto column gives its width.</summary>
    internal void Report(int column, double width)
    {
        if (width <= automatic[column] + 0.5) return;
        automatic[column] = Math.Ceiling(width);
        DispatcherQueue.TryEnqueue(InvalidateColumns);
    }

    internal void Resize(CfTableColumn column, double width, bool isFinal)
    {
        // The other columns keep their widths, so only the edge under the pointer moves.
        var offset = HasChecks ? 1 : 0;
        for (var index = 0; index < Columns.Count - 1; index++)
        {
            if (Columns[index].Width.IsStar) Columns[index].Width = new(Math.Round(Widths[index + offset]));
        }
        column.Width = new(Math.Round(Math.Max(column.MinWidth, width)));
        if (isFinal) ColumnResized?.Invoke(this, column);
    }

    internal void Press(CfTableColumn column)
    {
        var sort = new CfTableSort(column.Key, Sort is { IsDescending: false } old && old.Key == column.Key);
        Sort = sort;
        SortChanged?.Invoke(this, sort);
    }

    void ShowItems()
    {
        var selected = list.SelectedItems.ToHashSet();
        var column = Sort is { } sort ? Columns.FirstOrDefault(column => column.Key == sort.Key) : null;
        isSelecting = true;
        if (column?.SortBy is { } value && ItemsSource is IEnumerable items)
        {
            var all = items.Cast<object>();
            list.ItemsSource = (Sort!.IsDescending ? all.OrderByDescending(value) : all.OrderBy(value)).ToArray();
        }
        else if (!ReferenceEquals(list.ItemsSource, ItemsSource))
        {
            list.ItemsSource = ItemsSource;
        }
        if (selected.Count > 0 && list.SelectedItems.Count == 0) Select(selected.Contains);
        isSelecting = false;
        header.Update();
    }

    /// <summary>Selects items in ranges, because one after the other is slow in a long list.</summary>
    void Select(Func<object, bool> wants)
    {
        if (SelectionMode is ListViewSelectionMode.None) return;
        if (SelectionMode is ListViewSelectionMode.Single)
        {
            list.SelectedItem = list.Items.FirstOrDefault(wants);
            return;
        }
        var count = list.Items.Count;
        for (var index = 0; index < count; index++)
        {
            var first = index;
            while (index < count && wants(list.Items[index])) index++;
            if (index > first) list.SelectRange(new(first, (uint)(index - first)));
        }
    }

    void OnSelectionChanged(object sender, SelectionChangedEventArgs args)
    {
        if (isSelecting) return;
        if (CanSelect is { } can)
        {
            isSelecting = true;
            foreach (var item in args.AddedItems.Where(item => !can(item)).ToArray()) list.SelectedItems.Remove(item);
            isSelecting = false;
        }
        header.Update();
        SelectionChanged?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>All, some, or none of the items that a person can select.</summary>
    internal bool? AllSelected
    {
        get
        {
            var selected = list.SelectedItems.Count;
            if (selected == 0) return false;
            return selected == (CanSelect is { } can ? list.Items.Count(can) : list.Items.Count) ? true : null;
        }
    }

    internal void ToggleAll()
    {
        isSelecting = true;
        if (AllSelected == true) list.DeselectRange(new(0, (uint)list.Items.Count));
        else Select(CanSelect ?? (_ => true));
        isSelecting = false;
        header.Update();
        SelectionChanged?.Invoke(this, EventArgs.Empty);
    }

    void BuildLoading()
    {
        loading.Children.Clear();
        for (var row = 0; row < LoadingRows; row++) loading.Children.Add(new CfTableLoadingRow(this, row == LoadingRows - 1, IsStriped && row % 2 == 1));
    }

    void Update()
    {
        if (GetTemplateChild("CaptionText") is not TextBlock caption) return;
        caption.Text = Caption;
        caption.Visibility = Show(Caption.Length > 0);
        var name = AutomationProperties.GetName(this);
        AutomationProperties.SetName(list, name.Length > 0 ? name : Caption);
        VisualStateManager.GoToState(this, IsHeaderMuted ? "Muted" : "Normal", false);
        var place = (Border)GetTemplateChild("LoadingPlace");
        AutomationProperties.SetName(place, LoadingLabel);
        place.Visibility = Show(IsLoading);
        var empty = (ContentPresenter)GetTemplateChild("EmptyPlace");
        var isEmpty = !IsLoading && IsEmpty && Empty is not null;
        // The table is already the frame of the message.
        if (Empty is CfEmptyState state) (state.BorderThickness, state.Padding) = (default, default);
        empty.Content = isEmpty ? Empty : null;
        empty.Visibility = Show(isEmpty);
        ((Border)GetTemplateChild("ListPlace")).Visibility = Show(!IsLoading && !isEmpty);
        header.Update();
        InvalidateColumns();
    }

    internal static Style Resource(string key) => (Style)Application.Current.Resources[key];

    static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;

    /// <summary>Updates the rows on the screen in the next step, because a change can move all of them.</summary>
    void Refresh()
    {
        if (isRefreshing) return;
        isRefreshing = true;
        DispatcherQueue.TryEnqueue(() =>
        {
            isRefreshing = false;
            foreach (var item in list.ItemsPanelRoot?.Children.OfType<ListViewItem>().ToArray() ?? [])
            {
                if (list.IndexFromContainer(item) is >= 0 and var index) Decorate(item, index);
            }
        });
    }

    internal void Decorate(ListViewItem container, int index)
    {
        container.SetBrush(BackgroundProperty, IsStriped && index % 2 == 1 ? CfColor.SurfaceMuted : CfColor.Surface);
        container.BorderThickness = new(0, 0, 0, index < list.Items.Count - 1 ? 1 : 0);
        VisualStateManager.GoToState(container, CurrentItem is { } current && Equals(current, list.Items[index]) ? "Current" : "NotCurrent", false);
        if (container.ContentTemplateRoot is CfTableRow row) row.Align(VerticalContentAlignment);
    }

    /// <summary>The name of a row for assistive technology.</summary>
    internal string NameOf(object item)
    {
        var headers = Columns.Where(column => column.IsRowHeader).DefaultIfEmpty(Columns.FirstOrDefault());
        return list.ContainerFromItem(item) is ListViewItem { ContentTemplateRoot: CfTableRow row }
            ? string.Join(" ", headers.OfType<CfTableColumn>().Select(column => row.TextOf(Columns.IndexOf(column))))
            : headers.FirstOrDefault()?.Cell?.Invoke(item) as string ?? $"{item}";
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>Assistive technology finds the header and the rows, but not the frame.</summary>
    sealed partial class Peer(CfTable owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override bool IsControlElementCore() => false;
        protected override bool IsContentElementCore() => false;
    }
}
