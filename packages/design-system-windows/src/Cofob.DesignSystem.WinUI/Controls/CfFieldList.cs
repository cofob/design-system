using System.Collections;
using System.Collections.Specialized;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>Rows of fields that a person adds and removes. The root of the ItemTemplate is a <see cref="CfFieldListRow"/>.</summary>
public sealed partial class CfFieldList : CfGroup
{
    /// <summary>The items. An ObservableCollection updates the rows.</summary>
    public static readonly DependencyProperty ItemsSourceProperty = DependencyProperty.Register(
        nameof(ItemsSource), typeof(object), typeof(CfFieldList), new(null, (target, args) => ((CfFieldList)target).Listen(args.OldValue, args.NewValue)));

    /// <summary>The fields of an item.</summary>
    public static readonly DependencyProperty ItemTemplateProperty = DependencyProperty.Register(
        nameof(ItemTemplate), typeof(DataTemplate), typeof(CfFieldList), new(null, (target, _) => ((CfFieldList)target).Rebuild()));

    /// <summary>The text of the button that adds a row.</summary>
    public static readonly DependencyProperty AddLabelProperty = DependencyProperty.Register(
        nameof(AddLabel), typeof(string), typeof(CfFieldList), new("Add", (target, args) => ((CfFieldList)target).add.Content = args.NewValue));

    /// <summary>The add button is off if the list has this number of rows. 0 is no limit.</summary>
    public static readonly DependencyProperty MaxProperty = DependencyProperty.Register(
        nameof(Max), typeof(int), typeof(CfFieldList), new(0, (target, _) => ((CfFieldList)target).Update()));

    readonly StackPanel rows = new();
    readonly Button add = new() { Content = "Add", Variant = CfVariant.Secondary, StartIcon = new FontIcon { Glyph = "\uE710" } };
    bool isWide;

    /// <summary>Creates the list.</summary>
    public CfFieldList()
    {
        var stack = new StackPanel { Children = { rows, add } };
        stack.SetResource(StackPanel.SpacingProperty, "CfSpace3");
        Content = stack;
        rows.SizeChanged += (_, args) =>
        {
            // The columns of the web start at a width of 36rem.
            if (isWide == args.NewSize.Width >= 576) return;
            isWide = !isWide;
            Update();
        };
        add.Click += (_, _) => Add();
    }

    /// <inheritdoc cref="ItemsSourceProperty"/>
    public IList? ItemsSource { get => (IList?)GetValue(ItemsSourceProperty); set => SetValue(ItemsSourceProperty, value); }

    /// <inheritdoc cref="ItemTemplateProperty"/>
    public DataTemplate? ItemTemplate { get => (DataTemplate?)GetValue(ItemTemplateProperty); set => SetValue(ItemTemplateProperty, value); }

    /// <inheritdoc cref="AddLabelProperty"/>
    public string AddLabel { get => (string)GetValue(AddLabelProperty); set => SetValue(AddLabelProperty, value); }

    /// <inheritdoc cref="MaxProperty"/>
    public int Max { get => (int)GetValue(MaxProperty); set => SetValue(MaxProperty, value); }

    /// <summary>Creates an empty item. Without it there is no add button.</summary>
    public Func<object>? CreateItem
    {
        get;
        set
        {
            field = value;
            Update();
        }
    }

    /// <summary>The name of a row for assistive technology. The number of the first row is 1.</summary>
    public Func<int, string> ItemLabel { get; set => Set(ref field, value); } = number => $"Row {number}";

    /// <summary>The name of the button that removes a row.</summary>
    public Func<string, string> RemoveLabel { get; set => Set(ref field, value); } = label => $"Remove {label}";

    /// <summary>The announcement after a row is removed.</summary>
    public Func<string, string> RemovedLabel { get; set => Set(ref field, value); } = label => $"{label} removed";

    private protected override bool IsErrorOnTop => true;

    void Set<T>(ref T field, T value)
    {
        field = value;
        Update();
    }

    void Listen(object? old, object? value)
    {
        if (old is INotifyCollectionChanged before) before.CollectionChanged -= OnChanged;
        if (value is INotifyCollectionChanged after) after.CollectionChanged += OnChanged;
        Rebuild();
    }

    void OnChanged(object? sender, NotifyCollectionChangedEventArgs args) => Rebuild();

    /// <summary>A row stays while its item is in the list, so the text and the focus stay too.</summary>
    void Rebuild()
    {
        var old = rows.Children.OfType<Row>().ToList();
        var next = new List<Row>();
        foreach (var item in ItemsSource ?? Array.Empty<object>())
        {
            var row = old.FirstOrDefault(row => ReferenceEquals(row.Item, item) && row.Template == ItemTemplate) ?? new Row(this, item, ItemTemplate);
            old.Remove(row);
            next.Add(row);
        }
        foreach (var row in old) rows.Children.Remove(row);
        for (var index = 0; index < next.Count; index++)
        {
            var place = rows.Children.IndexOf(next[index]);
            if (place == index) continue;
            if (place >= 0) rows.Children.RemoveAt(place);
            rows.Children.Insert(index, next[index]);
        }
        Update();
    }

    void Update()
    {
        rows.Visibility = rows.Children.Count > 0 ? Visibility.Visible : Visibility.Collapsed;
        add.Visibility = CreateItem is null ? Visibility.Collapsed : Visibility.Visible;
        add.IsEnabled = Max == 0 || rows.Children.Count < Max;
        for (var index = 0; index < rows.Children.Count; index++) ((Row)rows.Children[index]).Place(index, isWide);
    }

    void Add()
    {
        if (ItemsSource is not { } items || CreateItem is null) return;
        items.Add(CreateItem());
        if (items is not INotifyCollectionChanged) Rebuild();
        if (rows.Children.Count == 0) return;
        rows.UpdateLayout();
        CfField.FirstControl(((Row)rows.Children[^1]).Fields)?.Focus(FocusState.Programmatic);
    }

    void Remove(Row row)
    {
        var index = rows.Children.IndexOf(row);
        var label = ItemLabel(index + 1);
        ItemsSource!.Remove(row.Item);
        if (ItemsSource is not INotifyCollectionChanged) Rebuild();
        CfAnnounce.Say(this, RemovedLabel(label), nameof(CfFieldList));
        var next = rows.Children.Count == 0 ? null : (Row)rows.Children[Math.Min(index, rows.Children.Count - 1)];
        (next?.Button ?? add).Focus(FocusState.Programmatic);
    }

    /// <summary>The fields and the remove button of an item.</summary>
    sealed partial class Row : ContentControl
    {
        readonly CfFieldList list;
        readonly Border line = new() { Height = 1 };

        public Row(CfFieldList list, object? item, DataTemplate? template)
        {
            this.list = list;
            (Item, Template) = (item, template);
            IsTabStop = false;
            HorizontalContentAlignment = HorizontalAlignment.Stretch;
            Fields = template?.LoadContent() as FrameworkElement;
            if (Fields is not null) Fields.DataContext = item;
            Button = new() { Content = new FontIcon { Glyph = "\uE711" }, IsIconOnly = true, Variant = CfVariant.Ghost, VerticalAlignment = VerticalAlignment.Top };
            Button.SetBrush(ForegroundProperty, CfColor.TextMuted);
            Button.Click += (_, _) => list.Remove(this);
            line.SetBrush(Border.BackgroundProperty, CfColor.Border);
            var grid = new Grid
            {
                ColumnDefinitions = { new() { Width = new(1, GridUnitType.Star) }, new() { Width = GridLength.Auto } },
                Children = { Button },
            };
            grid.SetResource(Grid.ColumnSpacingProperty, "CfSpace2");
            Grid.SetColumn(Button, 1);
            if (Fields is not null) grid.Children.Insert(0, Fields);
            var stack = new StackPanel { Children = { line, grid } };
            stack.SetResource(StackPanel.SpacingProperty, "CfSpace4");
            Content = stack;
        }

        public object? Item { get; }
        public new DataTemplate? Template { get; }
        public FrameworkElement? Fields { get; }
        public Button Button { get; }

        public void Place(int index, bool wide)
        {
            var label = list.ItemLabel(index + 1);
            AutomationProperties.SetName(this, label);
            AutomationProperties.SetName(Button, list.RemoveLabel(label));
            line.Visibility = index > 0 && !wide ? Visibility.Visible : Visibility.Collapsed;
            this.SetResource(MarginProperty, wide ? "CfSpace2" : "CfSpace4", space => new Thickness(0, index > 0 ? (double)space : 0, 0, 0));
            // In a wide list only the first row has labels.
            var hasLabel = !wide || index == 0;
            if (Fields is CfFieldListRow row) (row.IsWide, row.HasLabels) = (wide, hasLabel);
            Button.SetResource(MarginProperty, "CfLineMd", line => new Thickness(0, hasLabel ? (double)line + CfResources.Number(this, "CfSpace1_5") : 0, 0, 0));
        }

        protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);
    }
}

/// <summary>
/// The fields of a row of a <see cref="CfFieldList"/>. They are in columns if the list is wide. A collapsed field has no column.
/// </summary>
public sealed partial class CfFieldListRow : Panel
{
    /// <summary>The widths of the columns, such as <c>2*,3*,Auto</c>. Without it all columns have the same width.</summary>
    public static readonly DependencyProperty ColumnsProperty = DependencyProperty.Register(
        nameof(Columns), typeof(string), typeof(CfFieldListRow), new("", (target, _) => ((CfFieldListRow)target).InvalidateMeasure()));

    /// <inheritdoc cref="ColumnsProperty"/>
    public string Columns { get => (string)GetValue(ColumnsProperty); set => SetValue(ColumnsProperty, value); }

    internal bool IsWide { get; set { field = value; InvalidateMeasure(); } }

    internal bool HasLabels { get; set { field = value; InvalidateMeasure(); } } = true;

    double Space => CfResources.Number(this, "CfSpace3");

    UIElement[] Shown => [.. Children.Where(child => child.Visibility == Visibility.Visible)];

    static bool IsChoice(UIElement child) => child is ToggleButton or ToggleSwitch;

    /// <summary>The widths of the columns. Auto has the width of the child.</summary>
    double[] Widths(UIElement[] fields, double width)
    {
        var parts = Columns.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var lengths = fields.Select((_, index) => index < parts.Length ? parts[index] : "*").ToArray();
        var free = width - Space * (fields.Length - 1);
        var result = new double[lengths.Length];
        for (var index = 0; index < lengths.Length; index++)
        {
            if (lengths[index].Contains('*')) continue;
            if (lengths[index] is "Auto")
            {
                fields[index].Measure(new(Math.Max(0, free), double.PositiveInfinity));
                result[index] = fields[index].DesiredSize.Width;
            }
            else result[index] = double.Parse(lengths[index], System.Globalization.CultureInfo.InvariantCulture);
            free -= result[index];
        }
        double Stars(string length) => length is "*" ? 1 : length.EndsWith('*') ? double.Parse(length[..^1], System.Globalization.CultureInfo.InvariantCulture) : 0;
        var stars = lengths.Sum(Stars);
        for (var index = 0; index < lengths.Length; index++)
        {
            if (Stars(lengths[index]) is > 0 and var part) result[index] = Math.Max(0, free) * part / stars;
        }
        return result;
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var fields = Shown;
        foreach (var child in Children.Except(fields)) child.Measure(default);
        foreach (var child in fields)
        {
            // A negative width hides the label. Assistive technology still reads the Header.
            if (!IsChoice(child)) CfTemplate.SetLabelWidth(child, IsWide && !HasLabels ? -1 : double.NaN);
        }
        if (!IsWide)
        {
            foreach (var child in fields) child.Measure(new(available.Width, double.PositiveInfinity));
            return new(available.Width, fields.Sum(child => child.DesiredSize.Height) + Space * Math.Max(0, fields.Length - 1));
        }
        var widths = Widths(fields, available.Width);
        for (var index = 0; index < widths.Length; index++) fields[index].Measure(new(widths[index], double.PositiveInfinity));
        return new(available.Width, fields.Length == 0 ? 0 : fields.Max(child => child.DesiredSize.Height + Top(child)));
    }

    /// <summary>A choice has no label on top, so it is in the middle of the box of the other fields.</summary>
    double Top(UIElement child)
    {
        if (!IsWide || !IsChoice(child)) return 0;
        var label = HasLabels ? CfResources.Number(this, "CfLineMd") + CfResources.Number(this, "CfSpace1_5") : 0;
        return label + Math.Max(0, (CfResources.Number(this, "CfControlHeightMd") - child.DesiredSize.Height) / 2);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var fields = Shown;
        var widths = IsWide ? Widths(fields, size.Width) : null;
        double position = 0;
        for (var index = 0; index < fields.Length; index++)
        {
            var child = fields[index];
            if (widths is null) child.Arrange(new(0, position, size.Width, child.DesiredSize.Height));
            else child.Arrange(new(position, Top(child), widths[index], child.DesiredSize.Height));
            position += Space + (widths is null ? child.DesiredSize.Height : widths[index]);
        }
        return size;
    }
}
