using System.Collections.ObjectModel;
using System.Globalization;
using Microsoft.UI.Input;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>A number of pixels, a share of the whole such as 40%, or Auto, which is the default.</summary>
[Windows.Foundation.Metadata.CreateFromString(MethodName = "Cofob.DesignSystem.CfLength.Parse")]
public readonly record struct CfLength
{
    /// <summary>Creates a length.</summary>
    public CfLength(double value, bool isPercent = false) => (Value, IsPercent, IsSet) = (value, isPercent, true);

    /// <summary>The number of pixels, or the percentage.</summary>
    public double Value { get; }

    /// <summary>The value is a percentage.</summary>
    public bool IsPercent { get; }

    /// <summary>The length is not Auto.</summary>
    public bool IsSet { get; }

    /// <summary>Reads 200, 40%, or Auto.</summary>
    public static CfLength Parse(string text) => text.Trim() is var trimmed && trimmed.Equals("Auto", StringComparison.OrdinalIgnoreCase)
        ? default
        : new(double.Parse(trimmed.TrimEnd('%'), CultureInfo.InvariantCulture), trimmed.EndsWith('%'));

    /// <summary>The number of pixels, or another number for Auto.</summary>
    internal double In(double total, double auto) => !IsSet ? auto : IsPercent ? Value / 100 * total : Value;

    /// <inheritdoc/>
    public override string ToString() => IsSet ? string.Create(CultureInfo.InvariantCulture, $"{Value}{(IsPercent ? "%" : "")}") : "Auto";
}

/// <summary>One area of a CfSplitter.</summary>
public sealed partial class CfSplitterPane : ContentControl
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfSplitterPane), new(value, (target, args) => ((CfSplitterPane)target).OnChanged(args)));

    /// <summary>The name of the pane. Assistive technology reads it at the line that changes the size.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    /// <summary>
    /// The size. It changes when a person moves the line. The last pane without a size takes the space that remains.
    /// </summary>
    public static readonly DependencyProperty SizeProperty = Register(nameof(Size), typeof(CfLength), default(CfLength));

    /// <summary>The first size, and the size after a double click on the line. Without it, it is the last Size from the application.</summary>
    public static readonly DependencyProperty DefaultSizeProperty = Register(nameof(DefaultSize), typeof(CfLength), default(CfLength));

    /// <summary>The smallest size. Without it, it is 40.</summary>
    public static readonly DependencyProperty MinSizeProperty = Register(nameof(MinSize), typeof(CfLength), default(CfLength));

    /// <summary>The largest size.</summary>
    public static readonly DependencyProperty MaxSizeProperty = Register(nameof(MaxSize), typeof(CfLength), default(CfLength));

    bool isMoving;
    CfLength initial;

    /// <summary>Creates the pane.</summary>
    public CfSplitterPane() => DefaultStyleKey = typeof(CfSplitterPane);

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }

    /// <inheritdoc cref="SizeProperty"/>
    public CfLength Size { get => (CfLength)GetValue(SizeProperty); set => SetValue(SizeProperty, value); }

    /// <inheritdoc cref="DefaultSizeProperty"/>
    public CfLength DefaultSize { get => (CfLength)GetValue(DefaultSizeProperty); set => SetValue(DefaultSizeProperty, value); }

    /// <inheritdoc cref="MinSizeProperty"/>
    public CfLength MinSize { get => (CfLength)GetValue(MinSizeProperty); set => SetValue(MinSizeProperty, value); }

    /// <inheritdoc cref="MaxSizeProperty"/>
    public CfLength MaxSize { get => (CfLength)GetValue(MaxSizeProperty); set => SetValue(MaxSizeProperty, value); }

    /// <summary>The size after a double click.</summary>
    internal CfLength Initial => DefaultSize.IsSet ? DefaultSize : initial;

    /// <summary>A size from a person. The pane remembers the one from the application.</summary>
    internal void Move(CfLength size)
    {
        isMoving = true;
        Size = size;
        isMoving = false;
    }

    void OnChanged(DependencyPropertyChangedEventArgs args)
    {
        if (args.Property == SizeProperty && !isMoving) initial = Size;
        if (args.Property == DefaultSizeProperty && !initial.IsSet) Move(DefaultSize);
        (Parent as CfSplitter)?.InvalidateMeasure();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label, AutomationControlType.Pane);
}

/// <summary>Areas next to each other or under each other. A person changes their sizes with the lines between them.</summary>
[ContentProperty(Name = nameof(Panes))]
public sealed partial class CfSplitter : Panel
{
    /// <summary>Puts the panes next to each other or under each other.</summary>
    public static readonly DependencyProperty OrientationProperty = DependencyProperty.Register(
        nameof(Orientation), typeof(Orientation), typeof(CfSplitter), new(Orientation.Horizontal, (target, _) => ((CfSplitter)target).Build(true)));

    const double smallest = 40;
    double[] sizes = [];

    /// <summary>Creates the splitter.</summary>
    public CfSplitter() => Panes.CollectionChanged += (_, _) => Build();

    /// <summary>The areas.</summary>
    public ObservableCollection<CfSplitterPane> Panes { get; } = [];

    /// <inheritdoc cref="OrientationProperty"/>
    public Orientation Orientation { get => (Orientation)GetValue(OrientationProperty); set => SetValue(OrientationProperty, value); }

    /// <summary>A person changes a size. The event comes for each step of a drag.</summary>
    public event EventHandler? SizesChanged;

    /// <summary>A drag, a key, or a double click has changed the sizes. Save them here.</summary>
    public event EventHandler? SizesCommitted;

    bool IsVertical => Orientation == Orientation.Vertical;

    double Total => IsVertical ? ActualHeight : ActualWidth;

    /// <summary>The pane that takes the remaining space.</summary>
    int Flexible => Panes.ToList().FindLastIndex(pane => !pane.Size.IsSet) is var last and >= 0 ? last : Panes.Count - 1;

    internal IEnumerable<CfSplitterLine> Lines => Children.OfType<CfSplitterLine>();

    /// <summary>The pane that a line changes. The direction is -1 for a line before its pane.</summary>
    internal (int Pane, int Direction) TargetOf(CfSplitterLine line)
    {
        var index = Lines.ToList().IndexOf(line);
        return index < Flexible ? (index, 1) : (index + 1, -1);
    }

    /// <summary>A pane that stays is always in the window, so its content keeps the focus and its position.</summary>
    void Build(bool isTurned = false)
    {
        var lines = isTurned ? [] : Lines.ToList();
        var next = new List<UIElement>();
        for (var index = 0; index < Panes.Count; index++)
        {
            if (index > 0) next.Add(index <= lines.Count ? lines[index - 1] : CreateLine());
            next.Add(Panes[index]);
        }
        foreach (var old in Children.Except(next).ToArray()) Children.Remove(old);
        for (var index = 0; index < next.Count; index++)
        {
            if (index < Children.Count && Children[index] == next[index]) continue;
            Children.Remove(next[index]);
            Children.Insert(index, next[index]);
        }
        InvalidateMeasure();

        CfSplitterLine CreateLine()
        {
            var line = new CfSplitterLine(this);
            // The line is over the panes, because its target is wider than the line.
            Canvas.SetZIndex(line, 1);
            return line;
        }
    }

    CfLength SizeOf(int index) => Panes[index].Size is { IsSet: true } size ? size : new(100d / Panes.Count, true);

    double Smallest(int index, double total) => Math.Max(0, Panes[index].MinSize.In(total, smallest));

    double[] Resolve(double total)
    {
        var count = Panes.Count;
        var free = Math.Max(0, total - (count - 1));
        var least = Enumerable.Range(0, count).Select(index => Smallest(index, total)).ToArray();
        // In a splitter that is smaller than all minimums together, each pane keeps its part of them.
        if (least.Sum() > free) return least.Select(value => value / least.Sum() * free).ToArray();
        var flexible = Flexible;
        var result = Enumerable.Range(0, count).Select(index => index == flexible
            ? least[index]
            : Math.Max(least[index], Math.Min(SizeOf(index).In(total, 0), Panes[index].MaxSize.In(total, double.PositiveInfinity)))).ToArray();
        // Without enough space each pane gives a part of its size, but not more than to its minimum.
        for (var missing = result.Sum() - free; missing > 0.01; missing = result.Sum() - free)
        {
            var give = Enumerable.Range(0, count).Where(index => result[index] > least[index] + 0.001).ToArray();
            var all = give.Sum(index => result[index]);
            foreach (var index in give) result[index] = Math.Max(least[index], result[index] - missing * result[index] / all);
        }
        result[flexible] += Math.Max(0, free - result.Sum());
        return result;
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        if (Panes.Count == 0) return default;
        var total = IsVertical ? available.Height : available.Width;
        if (double.IsInfinity(total)) total = Panes.Select((_, index) => Math.Max(Smallest(index, 0), Panes[index].Size is { IsPercent: false } size ? size.Value : 0)).Sum() + Panes.Count - 1;
        sizes = Resolve(total);
        double across = 0;
        for (var index = 0; index < Panes.Count; index++)
        {
            Panes[index].Measure(IsVertical ? new(available.Width, sizes[index]) : new(sizes[index], available.Height));
            across = Math.Max(across, IsVertical ? Panes[index].DesiredSize.Width : Panes[index].DesiredSize.Height);
        }
        foreach (var line in Lines) line.Measure(available);
        return IsVertical ? new(across, total) : new(total, across);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        if (Panes.Count == 0) return size;
        sizes = Resolve(IsVertical ? size.Height : size.Width);
        double start = 0;
        var pane = 0;
        foreach (var child in Children)
        {
            if (child is CfSplitterLine)
            {
                var edge = start + 0.5 - CfSplitterLine.Target / 2;
                child.Arrange(IsVertical ? new(0, edge, size.Width, CfSplitterLine.Target) : new(edge, 0, CfSplitterLine.Target, size.Height));
                start++;
                continue;
            }
            child.Arrange(IsVertical ? new(0, start, size.Width, sizes[pane]) : new(start, 0, sizes[pane], size.Height));
            start += sizes[pane++];
        }
        return size;
    }

    /// <summary>The size of a pane now, and how small and how large it can be.</summary>
    internal (double Value, double Minimum, double Maximum) RangeOf(int index)
    {
        if (index >= sizes.Length) return default;
        var (total, size, flexible) = (Total, sizes[index], Flexible);
        var minimum = Math.Min(Smallest(index, total), size);
        var free = size + Math.Max(0, sizes[flexible] - Smallest(flexible, total));
        return (size, minimum, Math.Max(minimum, Math.Min(free, Panes[index].MaxSize.In(total, double.PositiveInfinity))));
    }

    /// <summary>The sizes that the application sees, to go back after Escape.</summary>
    internal CfLength[] Snapshot() => Panes.Select(pane => pane.Size).ToArray();

    internal void Restore(CfLength[] saved)
    {
        for (var index = 0; index < saved.Length; index++) Panes[index].Move(saved[index]);
        SizesChanged?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>Changes one pane in its limits. The return value is false if nothing changes.</summary>
    internal bool Resize(int index, double length, bool commit)
    {
        UpdateLayout();
        var total = Total;
        if (total <= 0 || index >= sizes.Length) return false;
        var (value, minimum, maximum) = RangeOf(index);
        var next = Math.Clamp(length, minimum, maximum);
        if (Math.Abs(next - value) < 0.5) return false;
        // Panes that had no space for their size keep the size that they have now. Otherwise they would grow.
        for (var other = 0; other < Panes.Count; other++)
        {
            if (other == index || other == Flexible || Panes[other].Size is not { IsSet: true } wanted) continue;
            if (sizes[other] < Math.Min(wanted.In(total, 0), Panes[other].MaxSize.In(total, double.PositiveInfinity)) - 1) Panes[other].Move(ToSize(other, sizes[other]));
        }
        Panes[index].Move(ToSize(index, next));
        UpdateLayout();
        SizesChanged?.Invoke(this, EventArgs.Empty);
        if (commit) Commit();
        return true;

        CfLength ToSize(int pane, double pixels) =>
            SizeOf(pane).IsPercent ? new(Math.Round(pixels / total * 100, 2), true) : new(Math.Round(pixels));
    }

    /// <summary>Gives a pane the size from the application again.</summary>
    internal void Reset(int index)
    {
        if (Panes[index].Size == Panes[index].Initial) return;
        Panes[index].Move(Panes[index].Initial);
        UpdateLayout();
        SizesChanged?.Invoke(this, EventArgs.Empty);
        Commit();
    }

    internal void Commit() => SizesCommitted?.Invoke(this, EventArgs.Empty);

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);
}

/// <summary>The line between two panes.</summary>
sealed partial class CfSplitterLine : Grid
{
    /// <summary>The width of the area for the pointer. The line is in the middle of it.</summary>
    public const double Target = 11;
    const double step = 16;

    readonly CfSplitter owner;
    readonly Rectangle line = new();
    CfLength[]? before;
    double start, length;
    bool isMoved, isPointerOver;

    public CfSplitterLine(CfSplitter owner)
    {
        this.owner = owner;
        Background = new Microsoft.UI.Xaml.Media.SolidColorBrush(Microsoft.UI.Colors.Transparent);
        Children.Add(line);
        IsTabStop = true;
        UseSystemFocusVisuals = false;
        ProtectedCursor = InputSystemCursor.Create(IsVertical ? InputSystemCursorShape.SizeNorthSouth : InputSystemCursorShape.SizeWestEast);
        PointerEntered += (_, _) => { isPointerOver = true; Draw(); };
        PointerExited += (_, _) => { isPointerOver = false; Draw(); };
        GotFocus += (_, _) => Draw();
        LostFocus += (_, _) => Draw();
        PointerPressed += (_, args) =>
        {
            var point = args.GetCurrentPoint(owner);
            if (!point.Properties.IsLeftButtonPressed || !CapturePointer(args.Pointer)) return;
            args.Handled = true;
            Begin(IsVertical ? point.Position.Y : point.Position.X);
        };
        PointerMoved += (_, args) =>
        {
            var point = args.GetCurrentPoint(owner).Position;
            if (before is not null) Drag(IsVertical ? point.Y : point.X);
        };
        PointerReleased += (_, args) => ReleasePointerCapture(args.Pointer);
        PointerCaptureLost += (_, _) => End();
        DoubleTapped += (_, args) =>
        {
            args.Handled = true;
            owner.Reset(owner.TargetOf(this).Pane);
        };
        KeyDown += (_, args) => args.Handled = Press(args.Key);
        Draw();
    }

    bool IsVertical => owner.Orientation == Orientation.Vertical;

    /// <summary>The start of a drag. The position is in the splitter, so it is mirrored from right to left.</summary>
    internal void Begin(double position)
    {
        (start, before, isMoved) = (position, owner.Snapshot(), false);
        length = owner.RangeOf(owner.TargetOf(this).Pane).Value;
        Draw();
    }

    internal void Drag(double position)
    {
        var (pane, direction) = owner.TargetOf(this);
        isMoved |= owner.Resize(pane, length + (position - start) * direction, false);
    }

    internal void End()
    {
        if (before is null) return;
        before = null;
        Draw();
        if (isMoved) owner.Commit();
    }

    /// <summary>A key that changes the size. Escape goes back to the sizes before the drag.</summary>
    internal bool Press(VirtualKey key)
    {
        var (pane, direction) = owner.TargetOf(this);
        if (before is { } saved)
        {
            if (key != VirtualKey.Escape) return false;
            before = null;
            ReleasePointerCaptures();
            if (isMoved) owner.Restore(saved);
            Draw();
            return true;
        }
        var value = owner.RangeOf(pane).Value;
        // The keys follow the screen, and the layout is mirrored from right to left.
        if (!IsVertical && FlowDirection == FlowDirection.RightToLeft) direction = -direction;
        double? next = (key, IsVertical) switch
        {
            (VirtualKey.Left, false) or (VirtualKey.Up, true) => value - step * direction,
            (VirtualKey.Right, false) or (VirtualKey.Down, true) => value + step * direction,
            (VirtualKey.Home, _) => double.MinValue,
            (VirtualKey.End, _) => double.MaxValue,
            _ => null,
        };
        if (key == VirtualKey.Enter) owner.Reset(pane);
        else if (next is null) return false;
        else owner.Resize(pane, next.Value, true);
        return true;
    }

    internal void Draw()
    {
        var active = before is not null || FocusState == FocusState.Keyboard;
        var width = active ? 3 : 1;
        line.Width = IsVertical ? double.NaN : width;
        line.Height = IsVertical ? width : double.NaN;
        line.SetBrush(Shape.FillProperty, active || isPointerOver ? CfColor.Focus : CfColor.Border);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfSplitterLine line) : FrameworkElementAutomationPeer(line), IRangeValueProvider
    {
        (double Value, double Minimum, double Maximum) Range => line.owner.RangeOf(line.owner.TargetOf(line).Pane);

        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Thumb;
        protected override string GetNameCore() => line.owner.Panes[line.owner.TargetOf(line).Pane].Label is { Length: > 0 } label ? label : "Size";
        protected override AutomationOrientation GetOrientationCore() => line.IsVertical ? AutomationOrientation.Horizontal : AutomationOrientation.Vertical;
        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface == PatternInterface.RangeValue ? this : base.GetPatternCore(patternInterface);

        public bool IsReadOnly => false;
        public double LargeChange => step * 4;
        public double SmallChange => step;
        public double Value => Range.Value;
        public double Minimum => Range.Minimum;
        public double Maximum => Range.Maximum;
        public void SetValue(double value) => line.owner.Resize(line.owner.TargetOf(line).Pane, value, true);
    }
}
