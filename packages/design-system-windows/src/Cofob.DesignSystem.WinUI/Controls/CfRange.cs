using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>The common part of CfProgress, CfMeter, and CfCircularProgress: a value that a person cannot change.</summary>
public abstract partial class CfValueBar : RangeBase
{
    private protected static DependencyProperty Register(string name, Type type, object? value, Type? owner = null) =>
        DependencyProperty.Register(name, type, owner ?? typeof(CfValueBar), new(value, (target, _) => ((CfValueBar)target).Update()));

    /// <summary>What the value is. It is the name for assistive technology too.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    /// <summary>The text of the value. Without it, it is a percentage.</summary>
    public static readonly DependencyProperty ValueTextProperty = Register(nameof(ValueText), typeof(string), "");

    /// <summary>Shows the text of the value.</summary>
    public static readonly DependencyProperty ShowValueProperty = Register(nameof(ShowValue), typeof(bool), true);

    private protected CfValueBar()
    {
        Maximum = 100;
        ActualThemeChanged += (_, _) => Update();
        Loaded += (_, _) => Update();
        SizeChanged += (_, _) => Update();
    }

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }

    /// <inheritdoc cref="ValueTextProperty"/>
    public string ValueText { get => (string)GetValue(ValueTextProperty); set => SetValue(ValueTextProperty, value); }

    /// <inheritdoc cref="ShowValueProperty"/>
    public bool ShowValue { get => (bool)GetValue(ShowValueProperty); set => SetValue(ShowValueProperty, value); }

    /// <summary>The part of the way from Minimum to Maximum, from 0 to 1.</summary>
    internal double Fraction(double value) =>
        Maximum > Minimum && double.IsFinite(value) ? (Math.Clamp(value, Minimum, Maximum) - Minimum) / (Maximum - Minimum) : 0;

    private protected virtual bool HasValue => true;

    private protected string Text => ValueText.Length > 0 ? ValueText : HasValue ? CfFormat.Number(Fraction(Value), "P0") : "";

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override void OnValueChanged(double oldValue, double newValue)
    {
        base.OnValueChanged(oldValue, newValue);
        Update();
        if (HasValue && FrameworkElementAutomationPeer.FromElement(this) is Peer peer)
        {
            peer.RaisePropertyChangedEvent(RangeValuePatternIdentifiers.ValueProperty, Fraction(oldValue) * 100, peer.Percent);
        }
    }

    /// <inheritdoc/>
    protected override void OnMinimumChanged(double oldMinimum, double newMinimum)
    {
        base.OnMinimumChanged(oldMinimum, newMinimum);
        Update();
    }

    /// <inheritdoc/>
    protected override void OnMaximumChanged(double oldMaximum, double newMaximum)
    {
        base.OnMaximumChanged(oldMaximum, newMaximum);
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    private protected virtual string Kind => "progress bar";

    private protected virtual void Update()
    {
        AutomationProperties.SetItemStatus(this, Text);
        if (GetTemplateChild("LabelText") is not TextBlock label) return;
        label.Text = Label;
        var value = (TextBlock)GetTemplateChild("ValueText");
        value.Text = Text;
        value.Visibility = ShowValue ? Visibility.Visible : Visibility.Collapsed;
        ((UIElement)GetTemplateChild("Header")).Visibility = Label.Length > 0 || ShowValue ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <summary>A progress bar of UI Automation goes from 0 to 100. The text has the numbers of the application.</summary>
    sealed partial class Peer(CfValueBar owner) : FrameworkElementAutomationPeer(owner), IRangeValueProvider, IValueProvider
    {
        internal double Percent => owner.Fraction(owner.Value) * 100;

        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.ProgressBar;
        protected override string GetLocalizedControlTypeCore() => owner.Kind;
        protected override string GetNameCore() => AutomationProperties.GetName(owner) is { Length: > 0 } name ? name : owner.Label;
        protected override IList<AutomationPeer> GetChildrenCore() => [];
        protected override object? GetPatternCore(PatternInterface patternInterface) => patternInterface switch
        {
            PatternInterface.RangeValue => owner.HasValue ? this : null,
            PatternInterface.Value => owner.Text.Length > 0 ? this : null,
            _ => base.GetPatternCore(patternInterface),
        };

        bool IRangeValueProvider.IsReadOnly => true;
        double IRangeValueProvider.SmallChange => 0;
        double IRangeValueProvider.LargeChange => 0;
        double IRangeValueProvider.Minimum => 0;
        double IRangeValueProvider.Maximum => 100;
        double IRangeValueProvider.Value => Percent;
        void IRangeValueProvider.SetValue(double value) => throw new InvalidOperationException();

        bool IValueProvider.IsReadOnly => true;
        string IValueProvider.Value => owner.Text;
        void IValueProvider.SetValue(string value) => throw new InvalidOperationException();
    }
}

/// <summary>A ProgressBar with a label and the text of its value.</summary>
public sealed partial class CfProgress : CfValueBar
{
    /// <summary>The end of the work is not known.</summary>
    public static readonly DependencyProperty IsIndeterminateProperty = Register(nameof(IsIndeterminate), typeof(bool), false, typeof(CfProgress));

    /// <summary>A slow pulse shows that the work continues while the value stays.</summary>
    public static readonly DependencyProperty IsAnimatedProperty = Register(nameof(IsAnimated), typeof(bool), false, typeof(CfProgress));

    readonly CfLoop loop;

    /// <summary>Creates the bar.</summary>
    public CfProgress()
    {
        DefaultStyleKey = typeof(CfProgress);
        loop = new(this, () => Find(GetTemplateChild("Bar")) is { } bar ? CfLoop.Pulse(bar, 0.58, 1.4) : null);
    }

    /// <inheritdoc cref="IsIndeterminateProperty"/>
    public bool IsIndeterminate { get => (bool)GetValue(IsIndeterminateProperty); set => SetValue(IsIndeterminateProperty, value); }

    /// <inheritdoc cref="IsAnimatedProperty"/>
    public bool IsAnimated { get => (bool)GetValue(IsAnimatedProperty); set => SetValue(IsAnimatedProperty, value); }

    private protected override bool HasValue => !IsIndeterminate;

    private protected override void Update()
    {
        base.Update();
        if (GetTemplateChild("Bar") is not ProgressBar bar) return;
        (bar.Minimum, bar.Maximum, bar.Value, bar.IsIndeterminate) = (Minimum, Maximum, Value, IsIndeterminate);
        if (loop.IsOn != IsAnimated) loop.IsOn = IsAnimated;
    }

    static UIElement? Find(DependencyObject? parent)
    {
        if (parent is null) return null;
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(parent); index++)
        {
            var child = VisualTreeHelper.GetChild(parent, index);
            if (child is Rectangle { Name: "DeterminateProgressBarIndicator" } bar) return bar;
            if (Find(child) is { } found) return found;
        }
        return null;
    }
}

/// <summary>A value in a known range, such as the used space of a disk. WinUI has no control for it.</summary>
public sealed partial class CfMeter : CfValueBar
{
    /// <summary>Values under this number are low.</summary>
    public static readonly DependencyProperty LowProperty = Register(nameof(Low), typeof(double), double.NaN, typeof(CfMeter));

    /// <summary>Values over this number are high.</summary>
    public static readonly DependencyProperty HighProperty = Register(nameof(High), typeof(double), double.NaN, typeof(CfMeter));

    /// <summary>The best value. If it is lower than Low, a low value is good.</summary>
    public static readonly DependencyProperty OptimumProperty = Register(nameof(Optimum), typeof(double), double.NaN, typeof(CfMeter));

    /// <summary>Shows marks at Low and High.</summary>
    public static readonly DependencyProperty ShowThresholdsProperty = Register(nameof(ShowThresholds), typeof(bool), true, typeof(CfMeter));

    /// <summary>Creates the meter.</summary>
    public CfMeter() => DefaultStyleKey = typeof(CfMeter);

    /// <inheritdoc cref="LowProperty"/>
    public double Low { get => (double)GetValue(LowProperty); set => SetValue(LowProperty, value); }

    /// <inheritdoc cref="HighProperty"/>
    public double High { get => (double)GetValue(HighProperty); set => SetValue(HighProperty, value); }

    /// <inheritdoc cref="OptimumProperty"/>
    public double Optimum { get => (double)GetValue(OptimumProperty); set => SetValue(OptimumProperty, value); }

    /// <inheritdoc cref="ShowThresholdsProperty"/>
    public bool ShowThresholds { get => (bool)GetValue(ShowThresholdsProperty); set => SetValue(ShowThresholdsProperty, value); }

    private protected override string Kind => "meter";

    /// <summary>The distance to the range of the best value, as in HTML: 0 is good, 1 is not, and 2 is bad.</summary>
    internal int Level
    {
        get
        {
            var low = double.IsNaN(Low) ? Minimum : Math.Clamp(Low, Minimum, Maximum);
            var high = double.IsNaN(High) ? Maximum : Math.Clamp(High, low, Maximum);
            var optimum = double.IsNaN(Optimum) ? (Minimum + Maximum) / 2 : Math.Clamp(Optimum, Minimum, Maximum);
            if (optimum < low) return Value <= low ? 0 : Value <= high ? 1 : 2;
            if (optimum > high) return Value >= high ? 0 : Value >= low ? 1 : 2;
            return Value >= low && Value <= high ? 0 : 1;
        }
    }

    private protected override void Update()
    {
        base.Update();
        if (GetTemplateChild("Fill") is not Border fill) return;
        var width = ActualWidth;
        fill.Width = Fraction(Value) * width;
        fill.SetBrush(Border.BackgroundProperty, double.IsNaN(Low) && double.IsNaN(High)
            ? CfColor.Accent : Level switch { 0 => CfColor.Success, 1 => CfColor.Warning, _ => CfColor.Danger });
        Mark("LowMark", Low);
        Mark("HighMark", High);

        void Mark(string name, double value)
        {
            var mark = (FrameworkElement)GetTemplateChild(name);
            mark.Visibility = ShowThresholds && value > Minimum && value < Maximum ? Visibility.Visible : Visibility.Collapsed;
            mark.Margin = new(Fraction(value) * width - 1, -3, 0, -3);
        }
    }
}

/// <summary>A ring that shows how much is done. Cf.Size sets its size. Without a value, use a ProgressRing.</summary>
public sealed partial class CfCircularProgress : CfValueBar, ICfLook
{
    /// <summary>The ring turns while the work continues.</summary>
    public static readonly DependencyProperty IsAnimatedProperty = Register(nameof(IsAnimated), typeof(bool), false, typeof(CfCircularProgress));

    readonly CfLoop loop;

    /// <summary>Creates the ring.</summary>
    public CfCircularProgress()
    {
        DefaultStyleKey = typeof(CfCircularProgress);
        loop = new(this, Spin);
        UpdateLook();
    }

    /// <inheritdoc cref="IsAnimatedProperty"/>
    public bool IsAnimated { get => (bool)GetValue(IsAnimatedProperty); set => SetValue(IsAnimatedProperty, value); }

    void ICfLook.UpdateLook() => UpdateLook();

    void UpdateLook()
    {
        var (size, least) = Cf.GetSize(this) switch { CfSize.Xs or CfSize.Sm => (44d, 42d), CfSize.Lg => (72, 0), _ => (56, 50) };
        foreach (var side in (DependencyProperty[])[WidthProperty, HeightProperty]) this.SetResource(side, "CfDensityScale", scale => Math.Max(least, size * (double)scale));
        Update();
    }

    private protected override void Update()
    {
        if (loop is null) return;
        AutomationProperties.SetItemStatus(this, Text);
        if (GetTemplateChild("Arc") is not Microsoft.UI.Xaml.Shapes.Path arc || ActualWidth == 0) return;
        var text = (TextBlock)GetTemplateChild("ValueText");
        text.Text = Text;
        text.Visibility = ShowValue ? Visibility.Visible : Visibility.Collapsed;
        text.SetResource(TextBlock.FontSizeProperty, "CfFontXs", font => Cf.GetSize(this) is CfSize.Xs or CfSize.Sm ? 10d : font);

        // The web draws a ring with a radius of 18 and a line of 4 in a box of 44.
        var unit = ActualWidth / 44;
        var fraction = Math.Min(Fraction(Value), 0.99999);
        var angle = fraction * 2 * Math.PI;
        Point At(double turn) => new((22 + 18 * Math.Sin(turn)) * unit, (22 - 18 * Math.Cos(turn)) * unit);
        var track = (Shape)GetTemplateChild("Track");
        arc.StrokeThickness = track.StrokeThickness = 4 * unit;
        track.Margin = new(2 * unit);
        arc.Visibility = fraction > 0 ? Visibility.Visible : Visibility.Collapsed;
        arc.Data = new PathGeometry
        {
            Figures =
            [
                new PathFigure
                {
                    StartPoint = At(0),
                    Segments = [new ArcSegment { Point = At(angle), Size = new(18 * unit, 18 * unit), SweepDirection = SweepDirection.Clockwise, IsLargeArc = fraction > 0.5 }],
                },
            ],
        };
        if (loop.IsOn != IsAnimated) loop.IsOn = IsAnimated;
    }

    Storyboard? Spin()
    {
        if (GetTemplateChild("Ring") is not UIElement { RenderTransform: RotateTransform turn }) return null;
        var animation = new DoubleAnimation { From = 0, To = 360, Duration = TimeSpan.FromSeconds(0.9) };
        Storyboard.SetTarget(animation, turn);
        Storyboard.SetTargetProperty(animation, "Angle");
        var storyboard = new Storyboard();
        storyboard.Children.Add(animation);
        return storyboard;
    }
}

/// <summary>The moving part of a ProgressBar without a value. Without animations it is in the middle.</summary>
public sealed partial class CfSlide : Grid
{
    /// <summary>The color.</summary>
    public static readonly DependencyProperty FillProperty = DependencyProperty.Register(
        nameof(Fill), typeof(Brush), typeof(CfSlide), new(null, (target, args) => ((CfSlide)target).part.Background = (Brush)args.NewValue));

    readonly Border part = new() { HorizontalAlignment = HorizontalAlignment.Left, RenderTransform = new TranslateTransform() };

    /// <summary>Creates the part.</summary>
    public CfSlide()
    {
        Children.Add(part);
        var loop = new CfLoop(this, () =>
        {
            var storyboard = new Storyboard();
            CfLoop.Add(storyboard, part.RenderTransform, "X", (0, -0.4 * ActualWidth), (1.6, ActualWidth));
            return storyboard;
        })
        { IsOn = true };
        SizeChanged += (_, args) =>
        {
            part.Width = args.NewSize.Width * 0.4;
            ((TranslateTransform)part.RenderTransform).X = args.NewSize.Width * 0.3;
            Clip = new() { Rect = new(new Point(0, 0), args.NewSize) };
            loop.Update();
        };
    }

    /// <inheritdoc cref="FillProperty"/>
    public Brush? Fill { get => (Brush?)GetValue(FillProperty); set => SetValue(FillProperty, value); }
}
