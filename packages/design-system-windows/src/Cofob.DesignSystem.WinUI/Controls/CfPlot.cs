using Microsoft.UI.Input;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>
/// The field over a CfLineChart or a CfUptimeBar that moves the cursor with the pointer and the keyboard. Assistive technology
/// reads it as a slider. The templates use it.
/// </summary>
public sealed partial class CfPlot : Control
{
    int? hovered;
    int? selected;
    bool pressed;

    /// <summary>Creates the field.</summary>
    public CfPlot()
    {
        DefaultStyleKey = typeof(CfPlot);
        // A swipe up or down scrolls the page.
        ManipulationMode = ManipulationModes.TranslateX | ManipulationModes.System;
    }

    /// <summary>The number of places for the cursor.</summary>
    internal int Count { get; set; }

    /// <summary>The place that assistive technology reads, and from which the arrow keys go.</summary>
    internal int Index { get; private set; }

    /// <summary>The value at the place in words.</summary>
    internal string Text { get; private set; } = "";

    internal string Label { get; set; } = "";

    /// <summary>The cursor stays at the last place, and only a press moves it.</summary>
    internal bool Stays { get; set; }

    /// <summary>The place at a part of the width, from 0 to 1.</summary>
    internal Func<double, int>? Find { get; set; }

    /// <summary>The place that a press or a key chose. It ends with the focus.</summary>
    internal int? Selected => selected;

    /// <summary>The pointer or the keyboard moved the cursor. Without a number, the cursor went away.</summary>
    internal event Action<int?>? Moved;

    internal void Describe(int index, string text)
    {
        var (oldIndex, oldText) = (Index, Text);
        (Index, Text) = (index, text);
        AutomationProperties.SetItemStatus(this, text);
        if (FrameworkElementAutomationPeer.FromElement(this) is not { } peer) return;
        if (oldIndex != index) peer.RaisePropertyChangedEvent(RangeValuePatternIdentifiers.ValueProperty, (double)oldIndex, (double)index);
        if (oldText != text) peer.RaisePropertyChangedEvent(ValuePatternIdentifiers.ValueProperty, oldText, text);
    }

    void Report()
    {
        var index = Stays ? selected : hovered ?? selected;
        if (Stays && index is null) return;
        Moved?.Invoke(index);
    }

    /// <summary>A pointer is at a part of the width.</summary>
    internal void Point(double part, bool press)
    {
        if (Count == 0 || Find is null) return;
        var index = Math.Clamp(Find(Math.Clamp(part, 0, 1)), 0, Count - 1);
        if (press)
        {
            pressed = true;
            selected = hovered = index;
        }
        else
        {
            if (Stays && !pressed || hovered == index) return;
            hovered = index;
            if (pressed) selected = index;
        }
        Report();
    }

    /// <summary>The pointer is up, or it is not over the field any more.</summary>
    internal void Leave(bool isAway)
    {
        pressed = false;
        if (!isAway || Stays || hovered is null) return;
        hovered = null;
        Report();
    }

    /// <summary>The keyboard or assistive technology chose a place.</summary>
    internal void Select(int index)
    {
        if (Count == 0) return;
        hovered = null;
        selected = Math.Clamp(index, 0, Count - 1);
        Report();
    }

    double Part(PointerRoutedEventArgs args) => ActualWidth == 0 ? 0 : args.GetCurrentPoint(this).Position.X / ActualWidth;

    /// <inheritdoc/>
    protected override void OnPointerPressed(PointerRoutedEventArgs args)
    {
        base.OnPointerPressed(args);
        if (args.Pointer.PointerDeviceType == PointerDeviceType.Mouse && !args.GetCurrentPoint(this).Properties.IsLeftButtonPressed) return;
        CapturePointer(args.Pointer);
        Point(Part(args), true);
        Focus(FocusState.Pointer);
        args.Handled = true;
    }

    /// <inheritdoc/>
    protected override void OnPointerMoved(PointerRoutedEventArgs args)
    {
        base.OnPointerMoved(args);
        Point(Part(args), false);
    }

    /// <inheritdoc/>
    protected override void OnPointerReleased(PointerRoutedEventArgs args)
    {
        base.OnPointerReleased(args);
        var isOutside = Part(args) is < 0 or > 1;
        ReleasePointerCapture(args.Pointer);
        Leave(isOutside || args.Pointer.PointerDeviceType == PointerDeviceType.Touch);
    }

    /// <inheritdoc/>
    protected override void OnPointerExited(PointerRoutedEventArgs args)
    {
        base.OnPointerExited(args);
        if (!pressed) Leave(true);
    }

    /// <inheritdoc/>
    protected override void OnPointerCanceled(PointerRoutedEventArgs args)
    {
        base.OnPointerCanceled(args);
        Leave(true);
    }

    /// <inheritdoc/>
    protected override void OnPointerCaptureLost(PointerRoutedEventArgs args)
    {
        base.OnPointerCaptureLost(args);
        pressed = false;
    }

    /// <inheritdoc/>
    protected override void OnGotFocus(RoutedEventArgs args)
    {
        base.OnGotFocus(args);
        if (Stays || pressed || selected is not null || Count == 0) return;
        selected = Index;
        Report();
    }

    /// <inheritdoc/>
    protected override void OnLostFocus(RoutedEventArgs args)
    {
        base.OnLostFocus(args);
        selected = null;
        if (!Stays) Report();
    }

    /// <inheritdoc/>
    protected override void OnKeyDown(KeyRoutedEventArgs args)
    {
        base.OnKeyDown(args);
        if (args.Handled) return;
        var forward = FlowDirection == FlowDirection.LeftToRight ? 1 : -1;
        var page = Math.Max(1, Count / 10);
        int? next = args.Key switch
        {
            VirtualKey.Right => Index + forward,
            VirtualKey.Left => Index - forward,
            VirtualKey.Up => Index + 1,
            VirtualKey.Down => Index - 1,
            VirtualKey.PageUp => Index + page,
            VirtualKey.PageDown => Index - page,
            VirtualKey.Home => 0,
            VirtualKey.End => Count - 1,
            _ => null,
        };
        if (next is null) return;
        Select(next.Value);
        args.Handled = true;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfPlot owner) : FrameworkElementAutomationPeer(owner), IRangeValueProvider, IValueProvider
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Slider;
        protected override string GetNameCore() => owner.Label;
        protected override AutomationOrientation GetOrientationCore() => AutomationOrientation.Horizontal;
        protected override object? GetPatternCore(PatternInterface patternInterface) =>
            patternInterface is PatternInterface.RangeValue or PatternInterface.Value ? this : base.GetPatternCore(patternInterface);

        bool IRangeValueProvider.IsReadOnly => false;
        double IRangeValueProvider.SmallChange => 1;
        double IRangeValueProvider.LargeChange => Math.Max(1, owner.Count / 10);
        double IRangeValueProvider.Minimum => 0;
        double IRangeValueProvider.Maximum => Math.Max(0, owner.Count - 1);
        double IRangeValueProvider.Value => owner.Index;
        void IRangeValueProvider.SetValue(double value) => owner.Select((int)Math.Round(value));

        bool IValueProvider.IsReadOnly => true;
        string IValueProvider.Value => owner.Text;
        void IValueProvider.SetValue(string value) => throw new InvalidOperationException();
    }
}
