using Microsoft.UI.Input;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Markup;

namespace Cofob.DesignSystem;

/// <summary>The part of a field that a <see cref="CfFieldFrame"/> draws around the content.</summary>
public enum CfFrameKind
{
    /// <summary>A box for text.</summary>
    Text,

    /// <summary>A box that opens a list or a calendar.</summary>
    Picker,

    /// <summary>No box.</summary>
    Plain,
}

/// <summary>
/// The label, the box, and the message of a field. The templates of the fields use it. Applications use
/// <see cref="CfField"/>.
/// </summary>
[ContentProperty(Name = nameof(Content))]
public sealed partial class CfFieldFrame : Control
{
    static DependencyProperty Register(string name, Type type, object? defaultValue, PropertyChangedCallback? changed = null) =>
        DependencyProperty.Register(name, type, typeof(CfFieldFrame), new(defaultValue, changed));

    static void Arrange(DependencyObject target, DependencyPropertyChangedEventArgs args) => ((CfFieldFrame)target).Place();
    static void Show(DependencyObject target, DependencyPropertyChangedEventArgs args) => ((CfFieldFrame)target).UpdateStates();

    /// <summary>The control in the box. In a ContentControl, each empty ContentPresenter would show the content too.</summary>
    public static readonly DependencyProperty ContentProperty = Register(nameof(Content), typeof(object), null);

    /// <summary>The template of the content.</summary>
    public static readonly DependencyProperty ContentTemplateProperty = Register(nameof(ContentTemplate), typeof(DataTemplate), null);

    /// <summary>The label.</summary>
    public static readonly DependencyProperty HeaderProperty = Register(nameof(Header), typeof(object), null, Arrange);

    /// <summary>The template of the label.</summary>
    public static readonly DependencyProperty HeaderTemplateProperty = Register(nameof(HeaderTemplate), typeof(DataTemplate), null);

    /// <summary>Shown at the end of the label, such as the value of a slider.</summary>
    public static readonly DependencyProperty HeaderEndProperty = Register(nameof(HeaderEnd), typeof(object), null);

    /// <summary>The hint under the box.</summary>
    public static readonly DependencyProperty HintProperty = Register(nameof(Hint), typeof(object), null);

    /// <summary>The error under the box. It replaces the hint.</summary>
    public static readonly DependencyProperty ErrorProperty = Register(nameof(Error), typeof(string), "");

    /// <summary>Shown at the end of the message, such as the number of characters.</summary>
    public static readonly DependencyProperty MessageEndProperty = Register(nameof(MessageEnd), typeof(object), null);

    /// <summary>Visible while the box has the border of an error.</summary>
    public static readonly DependencyProperty ErrorVisibilityProperty =
        Register(nameof(ErrorVisibility), typeof(Visibility), Visibility.Collapsed);

    /// <summary>Visible if the field is required.</summary>
    public static readonly DependencyProperty RequiredVisibilityProperty =
        Register(nameof(RequiredVisibility), typeof(Visibility), Visibility.Collapsed);

    /// <summary>Content at the start of the box.</summary>
    public static readonly DependencyProperty LeadingProperty = Register(nameof(Leading), typeof(object), null, Arrange);

    /// <summary>Content at the end of the box.</summary>
    public static readonly DependencyProperty TrailingProperty = Register(nameof(Trailing), typeof(object), null, Arrange);

    /// <summary>What the frame draws around the content.</summary>
    public static readonly DependencyProperty KindProperty = Register(nameof(Kind), typeof(CfFrameKind), CfFrameKind.Text, Show);

    /// <summary>Normal, PointerOver, Pressed, or Disabled.</summary>
    public static readonly DependencyProperty StateProperty = Register(nameof(State), typeof(string), "Normal", Show);

    /// <summary>Shows the focus.</summary>
    public static readonly DependencyProperty IsFocusShownProperty = Register(nameof(IsFocusShown), typeof(bool), false, Show);

    /// <summary>The control has other controls in the box, so the frame finds the states.</summary>
    public static readonly DependencyProperty IsCompositeProperty = Register(nameof(IsComposite), typeof(bool), false);

    /// <summary>The smallest height of the box.</summary>
    public static readonly DependencyProperty BoxHeightProperty = Register(nameof(BoxHeight), typeof(double), 0d);

    /// <summary>The width of the label at the side. Without a number the label is on top. A negative number hides it.</summary>
    public static readonly DependencyProperty LabelWidthProperty = Register(nameof(LabelWidth), typeof(double), double.NaN, Arrange);

    /// <summary>A label at the side is at the top of the box and not in the middle.</summary>
    public static readonly DependencyProperty IsTallProperty = Register(nameof(IsTall), typeof(bool), false, Arrange);

    /// <summary>A horizontal move of the pointer on the label or on the leading content changes the value.</summary>
    public static readonly DependencyProperty IsScrubEnabledProperty = Register(nameof(IsScrubEnabled), typeof(bool), false, Arrange);

    /// <summary>The last frame with an icon or other content.</summary>
    static readonly DependencyProperty FrameProperty =
        DependencyProperty.RegisterAttached("Frame", typeof(object), typeof(CfFieldFrame), new(null));

    /// <summary>The field has a new frame, so this one must not take the content back.</summary>
    bool isReplaced;
    (Viewbox Box, ContentPresenter Presenter)[] slots = [];

    /// <summary>Creates the frame.</summary>
    public CfFieldFrame()
    {
        DefaultStyleKey = typeof(CfFieldFrame);
        IsEnabledChanged += (_, _) => UpdateStates();
        GotFocus += (_, args) =>
        {
            if (IsComposite) IsFocusShown = args.OriginalSource is TextBox or PasswordBox || IsKeyboardFocus(args.OriginalSource);
        };
        LostFocus += (_, _) =>
        {
            if (IsComposite) IsFocusShown = false;
        };
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public object? Content { get => GetValue(ContentProperty); set => SetValue(ContentProperty, value); }
    public DataTemplate? ContentTemplate { get => (DataTemplate?)GetValue(ContentTemplateProperty); set => SetValue(ContentTemplateProperty, value); }
    public object? Header { get => GetValue(HeaderProperty); set => SetValue(HeaderProperty, value); }
    public DataTemplate? HeaderTemplate { get => (DataTemplate?)GetValue(HeaderTemplateProperty); set => SetValue(HeaderTemplateProperty, value); }
    public object? HeaderEnd { get => GetValue(HeaderEndProperty); set => SetValue(HeaderEndProperty, value); }
    public object? Hint { get => GetValue(HintProperty); set => SetValue(HintProperty, value); }
    public string? Error { get => (string?)GetValue(ErrorProperty); set => SetValue(ErrorProperty, value); }
    public object? MessageEnd { get => GetValue(MessageEndProperty); set => SetValue(MessageEndProperty, value); }
    public Visibility ErrorVisibility { get => (Visibility)GetValue(ErrorVisibilityProperty); set => SetValue(ErrorVisibilityProperty, value); }
    public Visibility RequiredVisibility { get => (Visibility)GetValue(RequiredVisibilityProperty); set => SetValue(RequiredVisibilityProperty, value); }
    public object? Leading { get => GetValue(LeadingProperty); set => SetValue(LeadingProperty, value); }
    public object? Trailing { get => GetValue(TrailingProperty); set => SetValue(TrailingProperty, value); }
    public CfFrameKind Kind { get => (CfFrameKind)GetValue(KindProperty); set => SetValue(KindProperty, value); }
    public string State { get => (string)GetValue(StateProperty); set => SetValue(StateProperty, value); }
    public bool IsFocusShown { get => (bool)GetValue(IsFocusShownProperty); set => SetValue(IsFocusShownProperty, value); }
    public bool IsComposite { get => (bool)GetValue(IsCompositeProperty); set => SetValue(IsCompositeProperty, value); }
    public double BoxHeight { get => (double)GetValue(BoxHeightProperty); set => SetValue(BoxHeightProperty, value); }
    public double LabelWidth { get => (double)GetValue(LabelWidthProperty); set => SetValue(LabelWidthProperty, value); }
    public bool IsTall { get => (bool)GetValue(IsTallProperty); set => SetValue(IsTallProperty, value); }
    public bool IsScrubEnabled { get => (bool)GetValue(IsScrubEnabledProperty); set => SetValue(IsScrubEnabledProperty, value); }
#pragma warning restore CS1591

    /// <summary>The pointer moved by a distance on the label or on the leading content. Shift makes it faster.</summary>
    internal event Action<double>? Scrubbed;

    internal void RaiseScrubbed(double distance) => Scrubbed?.Invoke(distance);

    /// <summary>A person drags the label.</summary>
    internal bool IsScrubbing
    {
        get;
        set
        {
            var ended = field && !value;
            field = value;
            if (ended) ScrubEnded?.Invoke();
        }
    }

    /// <summary>A person finished a drag of the label.</summary>
    internal event Action? ScrubEnded;

    static bool IsKeyboardFocus(object source) => source is UIElement { FocusState: FocusState.Keyboard };

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        FindSlots();
        if (GetTemplateChild("Box") is UIElement box)
        {
            box.PointerEntered += (_, _) => SetPointerState("PointerOver");
            box.PointerExited += (_, _) => SetPointerState("Normal");
            box.PointerCanceled += (_, _) => SetPointerState("Normal");
        }
        Place();
        UpdateStates();
    }

    void SetPointerState(string state)
    {
        if (IsComposite) State = state;
    }

    void UpdateStates()
    {
        VisualStateManager.GoToState(this, Kind.ToString(), false);
        VisualStateManager.GoToState(this, IsEnabled ? State : "Disabled", false);
        VisualStateManager.GoToState(this, !IsFocusShown ? "Unfocused" : Kind == CfFrameKind.Text ? "LineFocused" : "RingFocused", false);
    }

    /// <summary>Puts the label on top of the box or at its side.</summary>
    void Place()
    {
        if (GetTemplateChild("Root") is not Grid root) return;
        var label = (FrameworkElement)GetTemplateChild("Label");
        var labelEnd = (FrameworkElement)GetTemplateChild("HeaderEnd");
        var box = (FrameworkElement)GetTemplateChild("Box");
        var message = (FrameworkElement)GetTemplateChild("Message");
        var hasLabel = Header is not null and not "" && !(LabelWidth < 0);
        var side = LabelWidth >= 0;
        label.Visibility = hasLabel ? Visibility.Visible : Visibility.Collapsed;
        root.ColumnDefinitions[0].Width = side ? new(LabelWidth) : new(0);
        root.ColumnSpacing = side ? CfResources.Number(this, "CfSpace3") : 0;
        Put(label, side ? 1 : 0, 0, side ? 1 : 2);
        Put(labelEnd, side ? 1 : 0, 2, 1);
        Put(box, 1, side ? 1 : 0, !side ? 3 : HeaderEnd is null ? 2 : 1);
        Put(message, 2, side ? 1 : 0, side ? 2 : 3);
        // The margin under the label is for a label on top.
        if (side) label.Margin = IsTall ? new(0, CfResources.Number(this, "CfSpace2") + 1, 0, 0) : new(0);
        else label.SetResource(MarginProperty, "CfFieldLabelMargin");
        label.VerticalAlignment = !side ? VerticalAlignment.Bottom : IsTall ? VerticalAlignment.Top : VerticalAlignment.Center;
        labelEnd.VerticalAlignment = side ? VerticalAlignment.Center : VerticalAlignment.Top;

        SetSlot("Leading", Leading);
        SetSlot("Trailing", Trailing);
        foreach (var part in (string[])["Label", "LeadingArea"])
        {
            ((CfScrubArea)GetTemplateChild(part)).Frame = IsScrubEnabled ? this : null;
        }

        static void Put(FrameworkElement element, int row, int column, int span)
        {
            Grid.SetRow(element, row);
            Grid.SetColumn(element, column);
            Grid.SetColumnSpan(element, span);
        }
    }

    /// <summary>The places for other elements in the current template. GetTemplateChild does not find those of the last one.</summary>
    void FindSlots()
    {
        foreach (var (box, presenter) in slots)
        {
            box.Child = null;
            presenter.Content = null;
        }
        slots = GetTemplateChild("Root") is null ? [] : [Slot("Leading"), Slot("Trailing")];

        (Viewbox, ContentPresenter) Slot(string part) => ((Viewbox)GetTemplateChild($"{part}Icon"), (ContentPresenter)GetTemplateChild(part));
    }

    /// <summary>An icon gets the icon size of the density. Other content keeps its size.</summary>
    void SetSlot(string part, object? content)
    {
        if (isReplaced) return;
        var (box, presenter) = slots[part == "Leading" ? 0 : 1];
        var icon = content as IconElement;
        if (content is UIElement element) Take(element);
        if (box.Child != icon)
        {
            presenter.Content = null;
            box.Child = icon;
        }
        presenter.Content = icon is null ? content : null;
        box.Visibility = icon is null ? Visibility.Collapsed : Visibility.Visible;
        ((UIElement)GetTemplateChild($"{part}Area")).Visibility = content is null or "" ? Visibility.Collapsed : Visibility.Visible;
    }

    /// <summary>
    /// Takes an element out of the frame that has it. When a field gets another template, the new frame comes while the element
    /// is still in the old one, and an element cannot be in two places. The old frame is not in the window, so
    /// VisualTreeHelper does not find it.
    /// </summary>
    void Take(UIElement element)
    {
        if (element.GetValue(FrameProperty) is WeakReference<CfFieldFrame> reference && reference.TryGetTarget(out var old))
        {
            if (old == this) return;
            old.Release(element);
        }
        element.SetValue(FrameProperty, new WeakReference<CfFieldFrame>(this));
    }

    void Release(UIElement element)
    {
        foreach (var (box, presenter) in slots)
        {
            if (box.Child == element) box.Child = null;
            else if (ReferenceEquals(presenter.Content, element)) presenter.Content = null;
            else continue;
            isReplaced = true;
        }
    }
}

/// <summary>The label or the leading content of a field. A horizontal move of the pointer on it changes the value.</summary>
public sealed partial class CfScrubArea : Grid
{
    double last;

    /// <summary>Creates the area.</summary>
    public CfScrubArea()
    {
        // Without a background, only the letters get the pointer.
        Background = new Microsoft.UI.Xaml.Media.SolidColorBrush(Microsoft.UI.Colors.Transparent);
        PointerPressed += Start;
        PointerMoved += Scrub;
        PointerReleased += (_, args) => ReleasePointerCapture(args.Pointer);
        PointerCaptureLost += (_, _) => Frame?.IsScrubbing = false;
    }

    internal CfFieldFrame? Frame
    {
        get;
        set
        {
            field = value;
            ProtectedCursor = value is null ? null : InputSystemCursor.Create(InputSystemCursorShape.SizeWestEast);
        }
    }

    void Start(object sender, PointerRoutedEventArgs args)
    {
        if (Frame is not { IsEnabled: true } || !CapturePointer(args.Pointer)) return;
        last = args.GetCurrentPoint(null).Position.X;
        Frame.IsScrubbing = true;
        args.Handled = true;
    }

    void Scrub(object sender, PointerRoutedEventArgs args)
    {
        if (Frame is null || PointerCaptures is not { Count: > 0 }) return;
        var position = args.GetCurrentPoint(null).Position.X;
        var fast = args.KeyModifiers.HasFlag(Windows.System.VirtualKeyModifiers.Shift);
        Frame.RaiseScrubbed((position - last) * (fast ? 10 : 1));
        last = position;
        args.Handled = true;
    }
}
