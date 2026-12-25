using System.Globalization;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>A list in a <see cref="CfProse"/>. The children are <see cref="CfProseItem"/>.</summary>
public sealed partial class CfProseList : Panel
{
    /// <summary>The items have numbers.</summary>
    public static readonly DependencyProperty IsNumberedProperty =
        DependencyProperty.Register(nameof(IsNumbered), typeof(bool), typeof(CfProseList), new(false, Invalidate));

    /// <summary>The number of the first item.</summary>
    public static readonly DependencyProperty StartProperty =
        DependencyProperty.Register(nameof(Start), typeof(int), typeof(CfProseList), new(1, Invalidate));

    /// <summary>More space between the items, for items with several paragraphs.</summary>
    public static readonly DependencyProperty IsLooseProperty =
        DependencyProperty.Register(nameof(IsLoose), typeof(bool), typeof(CfProseList), new(false, Invalidate));

    /// <summary>Creates the list.</summary>
    public CfProseList()
    {
        ActualThemeChanged += (_, _) => InvalidateMeasure();
        Loaded += (_, _) => InvalidateMeasure();
    }

    /// <inheritdoc cref="IsNumberedProperty"/>
    public bool IsNumbered { get => (bool)GetValue(IsNumberedProperty); set => SetValue(IsNumberedProperty, value); }

    /// <inheritdoc cref="StartProperty"/>
    public int Start { get => (int)GetValue(StartProperty); set => SetValue(StartProperty, value); }

    /// <inheritdoc cref="IsLooseProperty"/>
    public bool IsLoose { get => (bool)GetValue(IsLooseProperty); set => SetValue(IsLooseProperty, value); }

    static void Invalidate(DependencyObject target, DependencyPropertyChangedEventArgs args) => ((UIElement)target).InvalidateMeasure();

    double Space => IsLoose ? CfResources.Number(this, "CfSpace3") : CfProse.Em(this) * 0.375;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var isNote = CfProse.IsInNote(this);
        var (space, level) = (Space, CfProse.Parents(this).Count(parent => parent is CfProseList));
        double width = 0, height = 0;
        for (var index = 0; index < Children.Count; index++)
        {
            (Children[index] as CfProseItem)?.SetMarker(IsNumbered ? Start + index : null, level, index + 1, Children.Count, isNote);
            Children[index].Measure(new(available.Width, double.PositiveInfinity));
            width = Math.Max(width, Children[index].DesiredSize.Width);
            height += Children[index].DesiredSize.Height + (index > 0 ? space : 0);
        }
        return new(width, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var (space, top) = (Space, 0d);
        foreach (var child in Children)
        {
            child.Arrange(new(0, top, size.Width, child.DesiredSize.Height));
            top += child.DesiredSize.Height + space;
        }
        return size;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, null, AutomationControlType.List);
}

/// <summary>An item of a <see cref="CfProseList"/>. The children are the elements of a <see cref="CfProse"/>.</summary>
[ContentProperty(Name = nameof(Blocks))]
public sealed partial class CfProseItem : Panel
{
    /// <summary>Shows a task that is done or open in place of the marker. It is null for an item that is not a task.</summary>
    public static readonly DependencyProperty IsDoneProperty =
        DependencyProperty.Register(nameof(IsDone), typeof(object), typeof(CfProseItem), new(null, (target, _) => ((CfProseItem)target).ShowMarker()));

    /// <summary>The name of a done task for assistive technology.</summary>
    public static readonly DependencyProperty DoneLabelProperty = DependencyProperty.Register(
        nameof(DoneLabel), typeof(string), typeof(CfProseItem), new("Completed", (target, _) => ((CfProseItem)target).ShowMarker()));

    /// <summary>The name of an open task for assistive technology.</summary>
    public static readonly DependencyProperty OpenLabelProperty = DependencyProperty.Register(
        nameof(OpenLabel), typeof(string), typeof(CfProseItem), new("Not completed", (target, _) => ((CfProseItem)target).ShowMarker()));

    readonly CfProse content = new() { IsInItem = true, Size = CfProseSize.Full };
    FrameworkElement? marker;
    int? number;
    int level = -1;
    bool isNote;

    /// <summary>Creates the item.</summary>
    public CfProseItem()
    {
        Children.Add(content);
        ActualThemeChanged += (_, _) => InvalidateMeasure();
    }

    /// <summary>The elements of the item.</summary>
    public UIElementCollection Blocks => content.Children;

    /// <inheritdoc cref="IsDoneProperty"/>
    public bool? IsDone { get => (bool?)GetValue(IsDoneProperty); set => SetValue(IsDoneProperty, value); }

    /// <inheritdoc cref="DoneLabelProperty"/>
    public string DoneLabel { get => (string)GetValue(DoneLabelProperty); set => SetValue(DoneLabelProperty, value); }

    /// <inheritdoc cref="OpenLabelProperty"/>
    public string OpenLabel { get => (string)GetValue(OpenLabelProperty); set => SetValue(OpenLabelProperty, value); }

    internal void SetMarker(int? number, int level, int position, int size, bool isNote)
    {
        AutomationProperties.SetPositionInSet(this, position);
        AutomationProperties.SetSizeOfSet(this, size);
        if (marker is not null && this.number == number && this.level == level) return;
        (this.number, this.level, this.isNote) = (number, level, isNote);
        ShowMarker();
    }

    void ShowMarker()
    {
        if (level < 0) return;
        if (marker is not null) Children.Remove(marker);
        marker = IsDone is { } done ? Task(done) : number is { } value ? Number(value, isNote) : Bullet();
        Children.Add(marker);
        InvalidateMeasure();
    }

    static TextBlock Number(int value, bool isNote)
    {
        var text = new TextBlock
        {
            Text = value.ToString(CultureInfo.InvariantCulture) + ".",
            Style = (Style)Application.Current.Resources[isNote ? "CfProseNoteStyle" : "CfProseTextStyle"],
            TextWrapping = TextWrapping.NoWrap,
            IsTextSelectionEnabled = false,
        };
        return text.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
    }

    Shape Bullet()
    {
        var size = CfProse.Em(this) * 0.32;
        Shape shape = level < 2 ? new Ellipse() : new Rectangle();
        (shape.Width, shape.Height) = (size, size);
        if (level != 1) return shape.SetBrush(Shape.FillProperty, CfColor.TextMuted);
        shape.StrokeThickness = 1;
        return shape.SetBrush(Shape.StrokeProperty, CfColor.TextMuted);
    }

    Border Task(bool done)
    {
        var size = Math.Round(CfProse.Em(this));
        var box = new Border { Width = size, Height = size, BorderThickness = new(1), CornerRadius = new(3) };
        box.SetBrush(Border.BackgroundProperty, done ? CfColor.Accent : CfColor.Surface);
        box.SetBrush(Border.BorderBrushProperty, done ? CfColor.Accent : CfColor.BorderStrong);
        if (done)
        {
            box.Child = new FontIcon { Glyph = "\uE73E", FontSize = size * 0.7 }.SetBrush(IconElement.ForegroundProperty, CfColor.AccentContrast);
            AutomationProperties.SetAccessibilityView(box.Child, AccessibilityView.Raw);
        }
        return box;
    }

    double Line => CfResources.Number(this, isNote ? "CfLineSm" : "CfProseLine");

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var indent = CfProse.Em(this) * 1.625;
        marker?.Measure(new(double.PositiveInfinity, double.PositiveInfinity));
        content.Measure(new(Math.Max(0, available.Width - indent), available.Height));
        return new(content.DesiredSize.Width + indent, Math.Max(content.DesiredSize.Height, Line));
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var em = CfProse.Em(this);
        content.Arrange(new(em * 1.625, 0, Math.Max(0, size.Width - em * 1.625), size.Height));
        if (marker is null) return size;
        var (width, height, line) = (marker.DesiredSize.Width, marker.DesiredSize.Height, Line);
        marker.Arrange(marker switch
        {
            TextBlock => new(em * 1.625 - width - em * 0.35, 0, width, height),
            Border => new(0, (line - height) / 2, width, height),
            _ => new(em * 1.625 - width - em * 0.5, (line - height) / 2 - em * 0.06, width, height),
        });
        return size;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfProseItem owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.ListItem;
        protected override string GetItemStatusCore() => owner.IsDone is { } done ? done ? owner.DoneLabel : owner.OpenLabel : "";

        protected override string GetNameCore()
        {
            var text = CfPlainText.Of(owner.content);
            return owner.IsDone is null ? text : $"{GetItemStatusCore()}: {text}";
        }
    }
}

/// <summary>A quotation in a <see cref="CfProse"/>. The children are the elements of a CfProse.</summary>
[ContentProperty(Name = nameof(Blocks))]
public sealed partial class CfProseQuote : Grid
{
    readonly CfProse content = new() { Size = CfProseSize.Full };

    /// <summary>Creates the quotation.</summary>
    public CfProseQuote()
    {
        Children.Add(content);
        this.SetResource(BorderThicknessProperty, "CfSpace1", space => new Thickness((double)space, 0, 0, 0));
        this.SetResource(PaddingProperty, "CfSpace4", space => new Thickness((double)space, 0, 0, 0));
        this.SetBrush(BorderBrushProperty, CfColor.Marker);
    }

    /// <summary>The elements of the quotation.</summary>
    public UIElementCollection Blocks => content.Children;
}

/// <summary>Lines of code in a <see cref="CfProse"/>. For a title and a copy button, use <see cref="CfCodeBlock"/>.</summary>
public sealed partial class CfProseCode : Grid
{
    /// <summary>The code.</summary>
    public static readonly DependencyProperty TextProperty = DependencyProperty.Register(
        nameof(Text), typeof(string), typeof(CfProseCode), new("", (target, args) => ((CfProseCode)target).text.Text = (string)args.NewValue));

    readonly TextBlock text = new() { TextWrapping = TextWrapping.NoWrap, IsTextSelectionEnabled = true, LineStackingStrategy = LineStackingStrategy.BlockLineHeight };

    /// <summary>Creates the code.</summary>
    public CfProseCode()
    {
        text.SetResource(TextBlock.FontFamilyProperty, "CfFontMono").SetResource(TextBlock.FontSizeProperty, "CfFontCode")
            .SetResource(TextBlock.LineHeightProperty, "CfProseLine").SetResource(MarginProperty, "CfCodeBlockTextMargin");
        text.SetBrush(TextBlock.ForegroundProperty, CfColor.Text);
        var scroller = new ScrollViewer { Style = (Style)Application.Current.Resources["CfSideScrollStyle"], Content = text };
        AutomationProperties.SetName(scroller, "Code");
        CfSideScroll.Attach(scroller);
        Children.Add(scroller);
        BorderThickness = new(1);
        this.SetResource(CornerRadiusProperty, "CfRadiusLg").SetBrush(BackgroundProperty, CfColor.Surface).SetBrush(BorderBrushProperty, CfColor.Border);
    }

    /// <inheritdoc cref="TextProperty"/>
    public string Text { get => (string)GetValue(TextProperty); set => SetValue(TextProperty, value ?? ""); }
}

/// <summary>A term and its meaning in a <see cref="CfProse"/>.</summary>
[ContentProperty(Name = nameof(Blocks))]
public sealed partial class CfProseDefinition : StackPanel
{
    /// <summary>The term.</summary>
    public static readonly DependencyProperty TermProperty = DependencyProperty.Register(
        nameof(Term), typeof(string), typeof(CfProseDefinition), new("", (target, args) => ((CfProseDefinition)target).term.Text = (string)args.NewValue));

    readonly TextBlock term = new() { Style = (Style)Application.Current.Resources["CfProseTextStyle"], FontWeight = FontWeights.SemiBold };
    readonly CfProse content = new() { Size = CfProseSize.Full };

    /// <summary>Creates the definition.</summary>
    public CfProseDefinition()
    {
        term.SetBrush(TextBlock.ForegroundProperty, CfColor.TextStrong);
        content.SetResource(MarginProperty, "CfFontMd", size => new Thickness((double)size * 1.625, 0, 0, 0));
        Children.Add(term);
        Children.Add(content);
    }

    /// <inheritdoc cref="TermProperty"/>
    public string Term { get => (string)GetValue(TermProperty); set => SetValue(TermProperty, value ?? ""); }

    /// <summary>The elements of the meaning.</summary>
    public UIElementCollection Blocks => content.Children;

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Term);
}

/// <summary>
/// A table with a few rows in a <see cref="CfProse"/>. It has the width of its content and scrolls to the side if there is no space.
/// For data, use <see cref="CfTable"/>.
/// </summary>
[ContentProperty(Name = nameof(Rows))]
public sealed partial class CfProseTable : Grid
{
    /// <summary>The table has the full width, a frame, a strong header, and stripes.</summary>
    public static readonly DependencyProperty IsFramedProperty = DependencyProperty.Register(
        nameof(IsFramed), typeof(bool), typeof(CfProseTable), new(false, (target, _) => ((CfProseTable)target).UpdateFrame()));

    /// <summary>The name of the area that scrolls, for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = DependencyProperty.Register(
        nameof(Label), typeof(string), typeof(CfProseTable), new("Table", (target, args) => AutomationProperties.SetName(((CfProseTable)target).scroller, (string)args.NewValue)));

    readonly Body body = new();
    readonly ScrollViewer scroller;

    /// <summary>Creates the table.</summary>
    public CfProseTable()
    {
        scroller = new ScrollViewer { Style = (Style)Application.Current.Resources["CfSideScrollStyle"], Content = body, HorizontalAlignment = HorizontalAlignment.Left };
        // The table has the direction of the page. Only code is always from left to right.
        scroller.ClearValue(FlowDirectionProperty);
        scroller.SetBinding(FlowDirectionProperty, new Microsoft.UI.Xaml.Data.Binding { Source = this, Path = new("FlowDirection") });
        AutomationProperties.SetName(scroller, "Table");
        CfSideScroll.Attach(scroller);
        Children.Add(scroller);
    }

    /// <inheritdoc cref="IsFramedProperty"/>
    public bool IsFramed { get => (bool)GetValue(IsFramedProperty); set => SetValue(IsFramedProperty, value); }

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value ?? ""); }

    void UpdateFrame()
    {
        body.IsFramed = IsFramed;
        body.InvalidateMeasure();
        BorderThickness = new(IsFramed ? 1 : 0);
        if (IsFramed)
        {
            this.SetBrush(BorderBrushProperty, CfColor.Border).SetBrush(BackgroundProperty, CfColor.Surface).SetResource(CornerRadiusProperty, "CfRadiusLg");
            return;
        }
        this.ClearResource(BorderBrushProperty);
        this.ClearResource(BackgroundProperty);
        this.ClearResource(CornerRadiusProperty);
    }

    /// <summary>The rows: <see cref="CfProseRow"/>.</summary>
    public UIElementCollection Rows => body.Children;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var width = Math.Max(0, available.Width - BorderThickness.Left - BorderThickness.Right);
        if (body.Available != width)
        {
            body.Available = width;
            body.InvalidateMeasure();
        }
        return base.MeasureOverride(available);
    }

    /// <summary>All rows with the same widths of the columns.</summary>
    internal sealed partial class Body : Panel
    {
        double[] widths = [];

        public bool IsFramed { get; set; }

        public double Available { get; set; } = double.PositiveInfinity;

        protected override Size MeasureOverride(Size available)
        {
            var rows = Children.OfType<CfProseRow>().ToArray();
            for (var index = 0; index < rows.Length; index++)
            {
                rows[index].Prepare();
                rows[index].SetFrame(IsFramed, index % 2 == (rows[0].IsHeader ? 0 : 1), index == rows.Length - 1);
            }
            var count = rows.Length == 0 ? 0 : rows.Max(row => row.Cells.Count);
            var (small, large) = (new double[count], new double[count]);
            foreach (var row in rows)
            {
                for (var index = 0; index < row.Cells.Count; index++)
                {
                    row.Cells[index].Measure(new(double.PositiveInfinity, double.PositiveInfinity));
                    large[index] = Math.Max(large[index], Math.Ceiling(row.Cells[index].DesiredSize.Width));
                }
            }
            for (var index = 0; index < count; index++) small[index] = Math.Min(large[index], 96);
            widths = Widths(small, large, Available, IsFramed);
            var height = 0d;
            foreach (var row in rows)
            {
                row.Widths = widths;
                row.InvalidateMeasure();
                row.Measure(new(widths.Sum(), double.PositiveInfinity));
                height += row.DesiredSize.Height;
            }
            return new(widths.Sum(), height);
        }

        /// <summary>Each column has its full width, or a part of it if all columns together have no space.</summary>
        static double[] Widths(double[] small, double[] large, double available, bool fills)
        {
            if (large.Sum() <= available)
            {
                // As in a browser, a column with more text gets more of the free space.
                var share = fills && double.IsFinite(available) && large.Sum() > 0 ? available / large.Sum() : 1;
                return large.Select(width => width * share).ToArray();
            }
            if (small.Sum() >= available) return small;
            var part = (available - small.Sum()) / (large.Sum() - small.Sum());
            return small.Zip(large, (from, to) => from + (to - from) * part).ToArray();
        }

        protected override Size ArrangeOverride(Size size)
        {
            var top = 0d;
            foreach (var row in Children.OfType<CfProseRow>())
            {
                row.Arrange(new(0, top, widths.Sum(), row.DesiredSize.Height));
                top += row.DesiredSize.Height;
            }
            return size;
        }

        protected override AutomationPeer OnCreateAutomationPeer() => new TablePeer(this);

        sealed partial class TablePeer(Body owner) : FrameworkElementAutomationPeer(owner), IGridProvider, ITableProvider
        {
            protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Table;
            protected override object? GetPatternCore(PatternInterface patternInterface) =>
                patternInterface is PatternInterface.Grid or PatternInterface.Table ? this : base.GetPatternCore(patternInterface);

            CfProseRow[] Rows => owner.Children.OfType<CfProseRow>().ToArray();

            protected override IList<AutomationPeer> GetChildrenCore() =>
                Rows.SelectMany(row => row.Cells).Select(CreatePeerForElement).OfType<AutomationPeer>().ToList();

            public int ColumnCount => owner.widths.Length;
            public int RowCount => Rows.Length;
            public IRawElementProviderSimple? GetItem(int row, int column) =>
                Rows.ElementAtOrDefault(row)?.Cells.ElementAtOrDefault(column) is { } cell && CreatePeerForElement(cell) is { } peer ? ProviderFromPeer(peer) : null;
            public RowOrColumnMajor RowOrColumnMajor => RowOrColumnMajor.RowMajor;
            public IRawElementProviderSimple[] GetColumnHeaders() =>
                Rows.Where(row => row.IsHeader).Take(1).SelectMany(row => row.Cells).Select(cell => ProviderFromPeer(CreatePeerForElement(cell))).ToArray();
            public IRawElementProviderSimple[] GetRowHeaders() => [];
        }
    }
}

/// <summary>A row of a <see cref="CfProseTable"/>. Each child is a cell.</summary>
[ContentProperty(Name = nameof(Children))]
public sealed partial class CfProseRow : Panel
{
    readonly Border line = new() { Height = 1 };

    /// <summary>Creates the row.</summary>
    public CfProseRow() => line.SetBrush(Border.BackgroundProperty, CfColor.Border);

    /// <summary>The row has the names of the columns.</summary>
    public bool IsHeader { get; set; }

    internal double[] Widths { get; set; } = [];

    internal List<UIElement> Cells { get; } = [];

    /// <summary>The colors of a table with a frame.</summary>
    internal void SetFrame(bool isFramed, bool isEven, bool isLast)
    {
        line.Visibility = isFramed && isLast ? Visibility.Collapsed : Visibility.Visible;
        if (!isFramed) this.ClearResource(BackgroundProperty);
        else this.SetBrush(BackgroundProperty, IsHeader ? CfColor.TableHeader : isEven ? CfColor.SurfaceMuted : CfColor.Surface);
        if (!IsHeader) return;
        foreach (var cell in Cells) ((Cell)cell).SetHeaderColor(isFramed ? CfColor.TableHeaderText : CfColor.TextStrong);
    }

    /// <summary>Puts each cell in a place with a space around it.</summary>
    internal void Prepare()
    {
        if (Children.Contains(line)) return;
        foreach (var child in Children.ToArray())
        {
            Children.Remove(child);
            if (child is TextBlock text)
            {
                CfProse.UseStyle(text, "CfProseCellStyle");
                if (IsHeader)
                {
                    text.FontWeight = FontWeights.SemiBold;
                    text.SetBrush(TextBlock.ForegroundProperty, CfColor.TextStrong);
                }
            }
            (child as CfProseText)?.MakeCell(IsHeader);
            var cell = new Cell(this, child);
            Cells.Add(cell);
            Children.Add(cell);
        }
        Children.Add(line);
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var height = 0d;
        for (var index = 0; index < Cells.Count; index++)
        {
            Cells[index].Measure(new(index < Widths.Length ? Widths[index] : 0, double.PositiveInfinity));
            height = Math.Max(height, Cells[index].DesiredSize.Height);
        }
        line.Measure(new(Widths.Sum(), 1));
        return new(Widths.Sum(), height + Line);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var left = 0d;
        for (var index = 0; index < Cells.Count && index < Widths.Length; index++)
        {
            Cells[index].Arrange(new(left, 0, Widths[index], size.Height - Line));
            left += Widths[index];
        }
        line.Arrange(new(0, size.Height - Line, size.Width, Line));
        return size;
    }

    double Line => line.Visibility == Visibility.Visible ? 1 : 0;

    sealed partial class Cell : Grid
    {
        readonly CfProseRow row;
        readonly UIElement content;

        public Cell(CfProseRow row, UIElement content)
        {
            (this.row, this.content) = (row, content);
            Children.Add(content);
            this.SetResource(PaddingProperty, "CfSpace2", block => new Thickness(0, (double)block, 0, (double)block));
            if (content is FrameworkElement element)
            {
                element.VerticalAlignment = VerticalAlignment.Top;
                element.SetResource(MarginProperty, "CfSpace3", side => new Thickness((double)side, 0, (double)side, 0));
            }
        }

        public void SetHeaderColor(CfColor color)
        {
            if (content is TextBlock text) text.SetBrush(TextBlock.ForegroundProperty, color);
            else if (content is CfProseText prose) prose.Text.SetBrush(RichTextBlock.ForegroundProperty, color);
        }

        protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

        sealed partial class Peer(Cell owner) : FrameworkElementAutomationPeer(owner), IGridItemProvider, ITableItemProvider
        {
            CfProseTable.Body Table => (CfProseTable.Body)VisualTreeHelper.GetParent(owner.row);
            protected override AutomationControlType GetAutomationControlTypeCore() =>
                owner.row.IsHeader ? AutomationControlType.HeaderItem : AutomationControlType.DataItem;
            protected override string GetNameCore() => CfPlainText.Of(owner.content);
            protected override object? GetPatternCore(PatternInterface patternInterface) =>
                patternInterface is PatternInterface.GridItem or PatternInterface.TableItem && !owner.row.IsHeader ? this : base.GetPatternCore(patternInterface);

            public int Column => owner.row.Cells.IndexOf(owner);
            public int Row => Table.Children.IndexOf(owner.row);
            public int ColumnSpan => 1;
            public int RowSpan => 1;
            public IRawElementProviderSimple ContainingGrid => ProviderFromPeer(CreatePeerForElement(Table));
            public IRawElementProviderSimple[] GetColumnHeaderItems() =>
                Table.Children.OfType<CfProseRow>().FirstOrDefault(row => row.IsHeader)?.Cells.ElementAtOrDefault(Column) is { } header
                    ? new[] { ProviderFromPeer(CreatePeerForElement(header)) } : Array.Empty<IRawElementProviderSimple>();
            public IRawElementProviderSimple[] GetRowHeaderItems() => Array.Empty<IRawElementProviderSimple>();
        }
    }
}
