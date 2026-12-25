using Microsoft.UI.Input;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Path = Microsoft.UI.Xaml.Shapes.Path;
using Windows.Foundation;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>Puts its parts into the columns of a table.</summary>
public abstract partial class CfTableCells : Panel
{
    internal CfTable? Table { get; set; }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        if (Table is not { } table) return default;
        var widths = table.Widths;
        var offset = table.HasChecks ? 1 : 0;
        double height = 0;
        for (var index = 0; index < Children.Count; index++)
        {
            if (Children[index] is CfTableHandle handle)
            {
                handle.Measure(new(CfTableHandle.Target, double.PositiveInfinity));
                continue;
            }
            if (index >= widths.Length) continue;
            if (index >= offset && table.Columns[index - offset].Width.IsAuto)
            {
                Children[index].Measure(new(double.PositiveInfinity, double.PositiveInfinity));
                table.Report(index - offset, Children[index].DesiredSize.Width);
            }
            Children[index].Measure(new(widths[index], double.PositiveInfinity));
            height = Math.Max(height, Children[index].DesiredSize.Height);
        }
        return new(table.TotalWidth, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var widths = Table?.Widths ?? [];
        double start = 0;
        var edges = new List<double>();
        for (var index = 0; index < Children.Count; index++)
        {
            if (Children[index] is CfTableHandle handle)
            {
                var column = Table!.Columns.IndexOf(handle.Column) + (Table.HasChecks ? 1 : 0);
                var edge = column < edges.Count ? edges[column] : 0;
                // The handle of the last column stays in the table.
                handle.Arrange(new(Math.Min(edge - CfTableHandle.Target / 2, Math.Max(0, size.Width - CfTableHandle.Target)), 0, CfTableHandle.Target, size.Height));
                continue;
            }
            if (index >= widths.Length) continue;
            Children[index].Arrange(new(start, 0, widths[index], size.Height));
            start += widths[index];
            edges.Add(start);
        }
        return size;
    }
}

/// <summary>The header of a table.</summary>
sealed partial class CfTableHeader : CfTableCells
{
    CheckBox? all;

    public CfTableHeader(CfTable table) => Table = table;

    public IEnumerable<CfTableHeaderCell> Cells => Children.OfType<CfTableHeaderCell>();

    public CheckBox? All => all;

    public void Build()
    {
        Children.Clear();
        all = null;
        if (Table!.HasChecks)
        {
            all = new CheckBox { IsThreeState = true, Style = CfTable.Resource("CfTableCheckStyle") };
            // The state follows the rows, and not the order of the states of a CheckBox.
            all.Click += (_, _) => Table.ToggleAll();
            Children.Add(new CfTableCell { Children = { all }, Style = CfTable.Resource("CfTableCellStyle") });
        }
        foreach (var column in Table.Columns) Children.Add(new CfTableHeaderCell(Table, column));
        if (Table.CanResizeColumns) foreach (var column in Table.Columns) Children.Add(new CfTableHandle(Table, column));
        Update();
    }

    public void Update()
    {
        if (all is not null)
        {
            all.IsChecked = Table!.AllSelected;
            all.IsEnabled = Table.List.Items.Count > 0;
            AutomationProperties.SetName(all, Table.SelectAllLabel);
        }
        foreach (var cell in Cells) cell.Update();
    }

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfTableHeader owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Header;
        protected override AutomationOrientation GetOrientationCore() => AutomationOrientation.Horizontal;
        protected override string GetNameCore() => AutomationProperties.GetName(owner.Table!.List);
    }
}

/// <summary>The label of a column, or the button that sorts it.</summary>
sealed partial class CfTableHeaderCell : Grid
{
    readonly CfTable table;
    readonly TextBlock text = new() { Style = CfTable.Resource("CfTableHeaderTextStyle") };
    readonly Path arrow = new() { Style = CfTable.Resource("CfTableArrowStyle") };
    readonly Button? button;

    public CfTableHeaderCell(CfTable table, CfTableColumn column)
    {
        (this.table, Column) = (table, column);
        Style = CfTable.Resource("CfTableCellStyle");
        if (!column.CanSort)
        {
            Children.Add(text);
            return;
        }
        var content = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 6 };
        content.Children.Add(text);
        content.Children.Insert(column.IsNumeric ? 0 : 1, arrow);
        button = new Button { Style = CfTable.Resource("CfTableSortStyle"), Content = content };
        button.Click += (_, _) => table.Press(Column);
        Children.Add(button);
    }

    public CfTableColumn Column { get; }

    public Button? Button => button;

    public void Update()
    {
        text.Text = Column.Header;
        var side = Column.IsNumeric ? HorizontalAlignment.Right : HorizontalAlignment.Left;
        text.HorizontalAlignment = side;
        if (button is null) return;
        button.HorizontalAlignment = side;
        AutomationProperties.SetName(button, Column.Header);
        bool? descending = table.Sort is { } sort && sort.Key == Column.Key ? sort.IsDescending : null;
        // One arrow for the order, or both arrows if another column is sorted.
        arrow.Data = descending switch
        {
            null => Shape([(4, 0), (8, 5), (0, 5)], [(4, 12), (8, 7), (0, 7)]),
            false => Shape([(4, 3.5), (8, 8.5), (0, 8.5)]),
            true => Shape([(4, 8.5), (8, 3.5), (0, 3.5)]),
        };
        arrow.Opacity = descending is null ? 0.7 : 1;
        foreach (var element in (FrameworkElement[])[this, button])
        {
            AutomationProperties.SetItemStatus(element, descending switch { null => "", true => "Descending", false => "Ascending" });
        }
    }

    static PathGeometry Shape(params (double X, double Y)[][] parts)
    {
        var shape = new PathGeometry();
        foreach (var points in parts)
        {
            var figure = new PathFigure { StartPoint = new(points[0].X, points[0].Y), IsClosed = true };
            foreach (var (x, y) in points.Skip(1)) figure.Segments.Add(new LineSegment { Point = new(x, y) });
            shape.Figures.Add(figure);
        }
        return shape;
    }

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfTableHeaderCell owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.HeaderItem;
        protected override string GetNameCore() => owner.Column.Header;
    }
}

/// <summary>The edge of a column that changes its width.</summary>
sealed partial class CfTableHandle : Grid
{
    /// <summary>The width of the area for the pointer. The line is in the middle of it.</summary>
    public const double Target = 11;
    const double step = 16;

    readonly CfTable table;
    readonly Rectangle line = new() { Width = 1 };
    (double Start, double Width, GridLength Before)? drag;
    bool isPointerOver;

    public CfTableHandle(CfTable table, CfTableColumn column)
    {
        (this.table, Column) = (table, column);
        Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent);
        Children.Add(line);
        IsTabStop = true;
        UseSystemFocusVisuals = false;
        ProtectedCursor = InputSystemCursor.Create(InputSystemCursorShape.SizeWestEast);
        PointerEntered += (_, _) => { isPointerOver = true; Draw(); };
        PointerExited += (_, _) => { isPointerOver = false; Draw(); };
        GotFocus += (_, _) => Draw();
        LostFocus += (_, _) => Draw();
        PointerPressed += (_, args) =>
        {
            if (!args.GetCurrentPoint(this).Properties.IsLeftButtonPressed || !CapturePointer(args.Pointer)) return;
            args.Handled = true;
            Begin(args.GetCurrentPoint(table).Position.X);
        };
        PointerMoved += (_, args) => Drag(args.GetCurrentPoint(table).Position.X);
        PointerReleased += (_, args) => ReleasePointerCapture(args.Pointer);
        PointerCaptureLost += (_, _) => End();
        KeyDown += (_, args) => args.Handled = Press(args.Key);
        Draw();
    }

    public CfTableColumn Column { get; }

    double CurrentWidth => table.Widths.ElementAtOrDefault(table.Columns.IndexOf(Column) + (table.HasChecks ? 1 : 0));

    internal void Begin(double position)
    {
        drag = (position, CurrentWidth, Column.Width);
        Draw();
    }

    internal void Drag(double position)
    {
        if (drag is { } start) table.Resize(Column, start.Width + position - start.Start, false);
    }

    internal void End()
    {
        if (drag is not { } start) return;
        drag = null;
        Draw();
        if (Column.Width != start.Before) table.Resize(Column, CurrentWidth, true);
    }

    /// <summary>The arrow keys change the width. Escape goes back to the width before the drag.</summary>
    internal bool Press(VirtualKey key)
    {
        if (drag is { } start)
        {
            if (key != VirtualKey.Escape) return false;
            drag = null;
            ReleasePointerCaptures();
            table.Resize(Column, start.Width, false);
            Draw();
            return true;
        }
        var direction = FlowDirection == FlowDirection.RightToLeft ? -1 : 1;
        if (key is not (VirtualKey.Left or VirtualKey.Right)) return false;
        table.Resize(Column, CurrentWidth + (key == VirtualKey.Right ? step : -step) * direction, true);
        return true;
    }

    void Draw()
    {
        var active = drag is not null || FocusState == FocusState.Keyboard;
        line.Width = active ? 3 : 1;
        line.SetBrush(Shape.FillProperty, active || isPointerOver ? CfColor.Focus : CfColor.BorderStrong);
    }

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfTableHandle handle) : FrameworkElementAutomationPeer(handle), IRangeValueProvider
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Thumb;
        protected override string GetNameCore() => handle.Column.Header;
        protected override AutomationOrientation GetOrientationCore() => AutomationOrientation.Vertical;
        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface == PatternInterface.RangeValue ? this : base.GetPatternCore(patternInterface);

        public bool IsReadOnly => false;
        public double LargeChange => step * 4;
        public double SmallChange => step;
        public double Value => handle.CurrentWidth;
        public double Minimum => handle.Column.MinWidth;
        public double Maximum => Math.Max(handle.CurrentWidth, 10000);
        public void SetValue(double value) => handle.table.Resize(handle.Column, value, true);
    }
}

/// <summary>One cell. Its padding comes from the density.</summary>
sealed partial class CfTableCell : Grid
{
    /// <summary>The column, but not in the cell of a checkbox.</summary>
    public CfTableColumn? Column { get; set; }

    public CfTableRow? Row { get; set; }

    /// <summary>The text for assistive technology.</summary>
    public string Text => string.Join(" ", TextsIn(this));

    static IEnumerable<string> TextsIn(DependencyObject element)
    {
        if (element is TextBlock text) return new string[] { text.Text }.Where(part => part.Length > 0);
        if (element is Control && AutomationProperties.GetName(element) is { Length: > 0 } name) return new string[] { name };
        return Enumerable.Range(0, VisualTreeHelper.GetChildrenCount(element)).SelectMany(index => TextsIn(VisualTreeHelper.GetChild(element, index)));
    }

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfTableCell owner) : FrameworkElementAutomationPeer(owner), IGridItemProvider, ITableItemProvider
    {
        protected override bool IsControlElementCore() => owner.Column is not null;
        protected override bool IsContentElementCore() => owner.Column is not null;
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Custom;
        protected override string GetLocalizedControlTypeCore() => "cell";
        protected override string GetNameCore() => owner.Text;

        // A plain text is already the name of the cell.
        protected override IList<AutomationPeer>? GetChildrenCore() =>
            owner.Children is [TextBlock] ? null : base.GetChildrenCore();

        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface is PatternInterface.GridItem or PatternInterface.TableItem && owner.Column is not null ? this : base.GetPatternCore(patternInterface);

        CfTable Table => owner.Row!.Table!;

        public int Column => Table.Columns.IndexOf(owner.Column!);
        public int ColumnSpan => 1;
        public int Row => Table.List.IndexFromContainer(owner.Row!.Container);
        public int RowSpan => 1;
        public IRawElementProviderSimple ContainingGrid => ProviderFromPeer(CreatePeerForElement(Table.List));
        public IRawElementProviderSimple[] GetColumnHeaderItems() => [ProviderFromPeer(CreatePeerForElement(Table.Header.Cells.ElementAt(Column)))];
        public IRawElementProviderSimple[] GetRowHeaderItems() =>
            owner.Row!.Cells.Where(cell => cell.Column!.IsRowHeader && cell != owner).Select(cell => ProviderFromPeer(CreatePeerForElement(cell))).ToArray();
    }
}

/// <summary>A row in a <see cref="CfTable"/>. The template of its list uses it.</summary>
public sealed partial class CfTableRow : CfTableCells
{
    CheckBox? check;
    object? item;

    internal ListViewItem? Container { get; private set; }

    internal IEnumerable<CfTableCell> Cells => Children.OfType<CfTableCell>().Where(cell => cell.Column is not null);

    internal CheckBox? Check => check;

    internal void Show(CfTable table, ListViewItem container, object value)
    {
        item = value;
        if (Table != table)
        {
            (Table, Container) = (table, container);
            container.RegisterPropertyChangedCallback(SelectorItem.IsSelectedProperty, (_, _) => ShowSelection());
            Build();
            return;
        }
        Fill();
    }

    internal void Build()
    {
        Children.Clear();
        check = null;
        if (Table!.HasChecks)
        {
            // The row is the control. The mark only shows its state.
            check = new CheckBox { Style = CfTable.Resource("CfTableCheckStyle"), IsTabStop = false, IsHitTestVisible = false };
            AutomationProperties.SetAccessibilityView(check, AccessibilityView.Raw);
            Children.Add(new CfTableCell { Children = { check }, Style = CfTable.Resource("CfTableCellStyle") });
        }
        foreach (var column in Table.Columns)
        {
            var cell = new CfTableCell { Column = column, Row = this, Style = CfTable.Resource("CfTableCellStyle") };
            if (column.Cell is null && column.CellTemplate is null)
            {
                var text = TextFor(column);
                text.SetBinding(TextBlock.TextProperty, new Binding { Path = new(column.Path), Mode = BindingMode.OneWay });
                cell.Children.Add(text);
            }
            Children.Add(cell);
        }
        Align(Table.VerticalContentAlignment);
        Fill();
    }

    static TextBlock TextFor(CfTableColumn column) => new()
    {
        Style = CfTable.Resource(column.IsRowHeader ? "CfTableRowHeaderStyle" : "CfTableTextStyle"),
        TextAlignment = column.IsNumeric ? TextAlignment.Right : TextAlignment.Left,
    };

    /// <summary>The list uses a row again for another item.</summary>
    void Fill()
    {
        DataContext = item;
        foreach (var cell in Cells)
        {
            var column = cell.Column!;
            if (column.Cell is { } content)
            {
                var value = content(item!);
                if (value is not UIElement && cell.Children is [TextBlock old])
                {
                    old.Text = $"{value}";
                    continue;
                }
                cell.Children.Clear();
                if (value is not UIElement element)
                {
                    element = TextFor(column);
                    ((TextBlock)element).Text = $"{value}";
                }
                cell.Children.Add(element);
            }
            else if (column.CellTemplate is { } template)
            {
                if (cell.Children is not [ContentPresenter presenter])
                {
                    presenter = new ContentPresenter { ContentTemplate = template, HorizontalAlignment = column.IsNumeric ? HorizontalAlignment.Right : HorizontalAlignment.Stretch };
                    cell.Children.Clear();
                    cell.Children.Add(presenter);
                }
                presenter.Content = item;
            }
        }
        ShowSelection();
    }

    void ShowSelection()
    {
        if (check is null) return;
        check.IsChecked = Container!.IsSelected;
        check.IsEnabled = Table!.CanSelect?.Invoke(item!) ?? true;
    }

    internal void Align(VerticalAlignment side)
    {
        foreach (var cell in Children.OfType<CfTableCell>())
        {
            foreach (var child in cell.Children.OfType<FrameworkElement>()) child.VerticalAlignment = side;
        }
    }

    internal string TextOf(int column) => Cells.ElementAtOrDefault(column)?.Text ?? "";
}

/// <summary>A row with gray lines during the first load.</summary>
sealed partial class CfTableLoadingRow : CfTableCells
{
    public CfTableLoadingRow(CfTable table, bool isLast, bool isMuted)
    {
        Table = table;
        this.SetBrush(BackgroundProperty, isMuted ? CfColor.SurfaceMuted : CfColor.Surface);
        if (table.HasChecks) Children.Add(new Grid());
        foreach (var _ in table.Columns)
        {
            var place = new Grid { ColumnDefinitions = { new() { Width = new(3, GridUnitType.Star) }, new() { Width = new(2, GridUnitType.Star) } } };
            // A row with gray lines is as high as a row with text.
            place.SetResource(MinHeightProperty, "CfTableLine");
            place.Children.Add(new CfSkeleton { Style = CfTable.Resource("CfTableSkeletonStyle") });
            // The line under the row is one line, so each cell draws a part of it.
            Children.Add(new CfTableCell { Children = { place }, Style = CfTable.Resource("CfTableCellStyle"), BorderThickness = new(0, 0, 0, isLast ? 0 : 1) }
                .SetBrush(Grid.BorderBrushProperty, CfColor.Border));
        }
    }
}

/// <summary>The list with the rows of a table.</summary>
sealed partial class CfTableList : ListView
{
    readonly CfTable table;

    public CfTableList(CfTable table)
    {
        this.table = table;
        Style = CfTable.Resource("CfTableListStyle");
        SelectionMode = ListViewSelectionMode.None;
        ContainerContentChanging += (_, args) =>
        {
            if (args.InRecycleQueue || args.ItemContainer is not ListViewItem container || container.ContentTemplateRoot is not CfTableRow row) return;
            row.Show(table, container, args.Item);
            table.Decorate(container, args.ItemIndex);
        };
        Loaded += (_, _) =>
        {
            if (Scroller is not { } scroller) return;
            scroller.ViewChanged -= OnScroll;
            scroller.ViewChanged += OnScroll;
        };
    }

    ScrollViewer? Scroller => GetTemplateChild("ScrollViewer") as ScrollViewer;

    void OnScroll(object? sender, ScrollViewerViewChangedEventArgs args) => table.OnScroll(((ScrollViewer)sender!).HorizontalOffset);

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfTableList owner) : ListViewAutomationPeer(owner), IGridProvider, ITableProvider
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.DataGrid;
        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface is PatternInterface.Grid or PatternInterface.Table ? this : base.GetPatternCore(patternInterface);
        protected override ItemAutomationPeer OnCreateItemAutomationPeer(object item) => new RowPeer(item, this, owner.table);

        public int RowCount => owner.Items.Count;
        public int ColumnCount => owner.table.Columns.Count;
        public RowOrColumnMajor RowOrColumnMajor => RowOrColumnMajor.RowMajor;

        /// <summary>A row outside the screen has no cells, so the list scrolls to it.</summary>
        public IRawElementProviderSimple? GetItem(int row, int column)
        {
            if (row < 0 || row >= RowCount || column < 0 || column >= ColumnCount) throw new ArgumentOutOfRangeException(nameof(row));
            if (owner.ContainerFromIndex(row) is null)
            {
                owner.ScrollIntoView(owner.Items[row]);
                owner.UpdateLayout();
            }
            return owner.ContainerFromIndex(row) is ListViewItem { ContentTemplateRoot: CfTableRow cells }
                ? ProviderFromPeer(CreatePeerForElement(cells.Cells.ElementAt(column))) : null;
        }

        public IRawElementProviderSimple[] GetColumnHeaders() =>
            owner.table.Header.Cells.Select(cell => ProviderFromPeer(CreatePeerForElement(cell))).ToArray();
        public IRawElementProviderSimple[] GetRowHeaders() => [];
    }

    sealed partial class RowPeer(object item, ListViewBaseAutomationPeer list, CfTable table) : ListViewItemDataAutomationPeer(item, list)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.DataItem;
        protected override string GetNameCore() => table.NameOf(Item);
    }
}
