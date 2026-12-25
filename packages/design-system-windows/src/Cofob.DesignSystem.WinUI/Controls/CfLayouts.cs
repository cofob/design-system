using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>The largest width of a <see cref="CfContainer"/>.</summary>
public enum CfContainerSize
{
    /// <summary>672, for text.</summary>
    Narrow,

    /// <summary>1024.</summary>
    Default,

    /// <summary>1280.</summary>
    Wide,

    /// <summary>The full width without space at the sides.</summary>
    Full,
}

/// <summary>Puts the content of a page in the middle and limits its width.</summary>
public sealed partial class CfContainer : ContentControl
{
    /// <summary>The largest width.</summary>
    public static readonly DependencyProperty SizeProperty = DependencyProperty.Register(
        nameof(Size), typeof(CfContainerSize), typeof(CfContainer),
        new(CfContainerSize.Default, (target, _) => ((CfContainer)target).Update()));

    /// <summary>Creates the container.</summary>
    public CfContainer() => DefaultStyleKey = typeof(CfContainer);

    /// <inheritdoc cref="SizeProperty"/>
    public CfContainerSize Size { get => (CfContainerSize)GetValue(SizeProperty); set => SetValue(SizeProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    void Update() => VisualStateManager.GoToState(this, Size.ToString(), false);
}

/// <summary>Two parts next to each other. If the width is under 704, one part is under the other.</summary>
[ContentProperty(Name = nameof(Children))]
public sealed partial class CfSplit : CfPanel
{
    const double Narrow = 704;

    /// <summary>The part with a fixed width. Set <see cref="IsSideProperty"/> on one child.</summary>
    public static readonly DependencyProperty IsSideProperty =
        DependencyProperty.RegisterAttached("IsSide", typeof(bool), typeof(CfSplit), new(false));

    /// <summary>The width of the side part. The default is 224, scaled by the density.</summary>
    public static readonly DependencyProperty SideWidthProperty =
        DependencyProperty.Register(nameof(SideWidth), typeof(double), typeof(CfSplit), new(double.NaN, Invalidate));

    /// <summary>Hides the side part if there is no space next to the content.</summary>
    public static readonly DependencyProperty HidesNarrowSideProperty =
        DependencyProperty.Register(nameof(HidesNarrowSide), typeof(bool), typeof(CfSplit), new(false, Invalidate));

    /// <summary>The side part stays visible while the ScrollViewer around the layout scrolls. It works if both parts are next to each other.</summary>
    public static readonly DependencyProperty IsSideStickyProperty =
        DependencyProperty.Register(nameof(IsSideSticky), typeof(bool), typeof(CfSplit), new(false, (target, _) => ((CfSplit)target).Follow()));

    ScrollViewer? scroller;

    /// <summary>Creates the layout.</summary>
    public CfSplit()
    {
        Gap = CfGap.Lg;
        Loaded += (_, _) => Follow();
        Unloaded += (_, _) => Follow();
    }

    /// <inheritdoc cref="SideWidthProperty"/>
    public double SideWidth { get => (double)GetValue(SideWidthProperty); set => SetValue(SideWidthProperty, value); }

    /// <inheritdoc cref="HidesNarrowSideProperty"/>
    public bool HidesNarrowSide { get => (bool)GetValue(HidesNarrowSideProperty); set => SetValue(HidesNarrowSideProperty, value); }

    /// <inheritdoc cref="IsSideStickyProperty"/>
    public bool IsSideSticky { get => (bool)GetValue(IsSideStickyProperty); set => SetValue(IsSideStickyProperty, value); }

#pragma warning disable CS1591 // The property has the documentation.
    public static bool GetIsSide(UIElement element) => (bool)element.GetValue(IsSideProperty);
    public static void SetIsSide(UIElement element, bool value) => element.SetValue(IsSideProperty, value);
#pragma warning restore CS1591

    /// <summary>A section gives its header a width that follows the width of the section.</summary>
    internal Func<double, double>? SideWidthFor { get; set; }

    /// <summary>One part is always under the other, with the space of a section header.</summary>
    internal bool IsStacked
    {
        get;
        set
        {
            field = value;
            InvalidateMeasure();
        }
    }

    void Follow()
    {
        scroller?.ViewChanged -= OnViewChanged;
        scroller?.SizeChanged -= OnScrollerSizeChanged;
        scroller = IsSideSticky && IsLoaded ? CfProse.Parents(this).OfType<ScrollViewer>().FirstOrDefault() : null;
        scroller?.ViewChanged += OnViewChanged;
        scroller?.SizeChanged += OnScrollerSizeChanged;
        MoveSide();
    }

    void OnViewChanged(object? sender, ScrollViewerViewChangedEventArgs args) => MoveSide();

    void OnScrollerSizeChanged(object sender, SizeChangedEventArgs args) => MoveSide();

    /// <summary>Moves the side part down by the part of the layout that is over the visible area.</summary>
    void MoveSide()
    {
        if (Children.FirstOrDefault(GetIsSide) is not FrameworkElement side) return;
        var offset = 0d;
        if (scroller is not null && ActualWidth >= Narrow && !IsStacked)
        {
            var top = TransformToVisual(scroller).TransformPoint(default).Y;
            offset = Math.Clamp(-top, 0, Math.Max(0, ActualHeight - side.DesiredSize.Height));
        }
        if (side.RenderTransform is TranslateTransform move) move.Y = offset;
        else if (offset > 0) side.RenderTransform = new TranslateTransform { Y = offset };
    }

    /// <inheritdoc/>
    protected override CfAlign DefaultAlign => CfAlign.Stretch;

    // The header of a section is closer to its content.
    double Space(bool narrow) => CfResources.Number(this, IsStacked || SideWidthFor is not null && narrow ? "CfSpace4" : Cf.StackGapKey(Gap));

    double Side(double width) => SideWidthFor?.Invoke(width)
        ?? (double.IsNaN(SideWidth) ? 224 * CfResources.Number(this, "CfDensityScale") : SideWidth);

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var narrow = IsStacked || available.Width < Narrow || double.IsInfinity(available.Width);
        double width = 0, height = 0, shown = 0;
        foreach (var child in Shown)
        {
            var own = PartWidth(child, available.Width, narrow);
            child.Measure(new(own, double.PositiveInfinity));
            if (narrow && GetIsSide(child) && HidesNarrowSide) continue;
            shown++;
            width = Math.Max(width, child.DesiredSize.Width);
            height = narrow ? height + child.DesiredSize.Height : Math.Max(height, child.DesiredSize.Height);
        }
        if (narrow && shown > 1) height += Space(narrow) * (shown - 1);
        return new(double.IsInfinity(available.Width) ? width : available.Width, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var narrow = IsStacked || size.Width < Narrow;
        double position = 0;
        foreach (var child in Shown)
        {
            if (narrow && GetIsSide(child) && HidesNarrowSide)
            {
                // The part keeps its own visibility, so it is outside the clip of an empty place.
                child.Arrange(new(0, 0, 0, 0));
                continue;
            }
            var width = PartWidth(child, size.Width, narrow);
            var (top, height) = narrow ? (position, child.DesiredSize.Height) : Place(child, size.Height, 0);
            child.Arrange(narrow ? new(0, top, width, height) : new(position, top, width, height));
            position += (narrow ? child.DesiredSize.Height : width) + Space(narrow);
        }
        return size;
    }

    double PartWidth(UIElement child, double available, bool narrow)
    {
        if (narrow) return available;
        var side = Side(available);
        return GetIsSide(child) ? side : Math.Max(0, available - Shown.Where(GetIsSide).Take(1).Sum(_ => side + Space(narrow)));
    }
}

/// <summary>The background of a <see cref="CfSection"/>.</summary>
public enum CfSectionSurface
{
    /// <summary>The background of the window.</summary>
    Canvas,

    /// <summary>A gray background.</summary>
    Subtle,

    /// <summary>A background in the accent color.</summary>
    Accent,
}

/// <summary>The place of the header of a <see cref="CfSection"/>.</summary>
public enum CfSectionLayout
{
    /// <summary>Over the content.</summary>
    Stacked,

    /// <summary>Next to the content if there is space.</summary>
    SideBySide,
}

/// <summary>A part of a page with an optional header.</summary>
public sealed partial class CfSection : ContentControl
{
    static DependencyProperty Register(string name, Type type, object? value) => DependencyProperty.Register(
        name, type, typeof(CfSection), new(value, (target, _) => ((CfSection)target).Update()));

    /// <summary>A short text over the title.</summary>
    public static readonly DependencyProperty EyebrowProperty = Register(nameof(Eyebrow), typeof(string), "");

    /// <summary>The title. It is a heading of level 2.</summary>
    public static readonly DependencyProperty TitleProperty = Register(nameof(Title), typeof(string), "");

    /// <summary>The level of the title for assistive technology, from 1 to 6.</summary>
    public static readonly DependencyProperty TitleLevelProperty = Register(nameof(TitleLevel), typeof(int), 2);

    /// <summary>The size of the title, if it is not the size of the level.</summary>
    public static readonly DependencyProperty TitleSizeProperty = Register(nameof(TitleSize), typeof(object), null);

    /// <summary>A text under the title.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(string), "");

    /// <summary>The background.</summary>
    public static readonly DependencyProperty SurfaceProperty = Register(nameof(Surface), typeof(CfSectionSurface), CfSectionSurface.Canvas);

    /// <summary>The space over and under the section: Sm, Md, or Lg. Without it, the panel around the section sets the space.</summary>
    public static readonly DependencyProperty SpacingProperty = Register(nameof(Spacing), typeof(object), null);

    /// <summary>The place of the header.</summary>
    public static readonly DependencyProperty LayoutProperty = Register(nameof(Layout), typeof(CfSectionLayout), CfSectionLayout.Stacked);

    /// <summary>Creates the section.</summary>
    public CfSection() => DefaultStyleKey = typeof(CfSection);

    /// <inheritdoc cref="EyebrowProperty"/>
    public string Eyebrow { get => (string)GetValue(EyebrowProperty); set => SetValue(EyebrowProperty, value); }

    /// <inheritdoc cref="TitleProperty"/>
    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }

    /// <inheritdoc cref="TitleLevelProperty"/>
    public int TitleLevel { get => (int)GetValue(TitleLevelProperty); set => SetValue(TitleLevelProperty, value); }

    /// <inheritdoc cref="TitleSizeProperty"/>
    public CfHeadingSize? TitleSize { get => (CfHeadingSize?)GetValue(TitleSizeProperty); set => SetValue(TitleSizeProperty, value); }

    /// <inheritdoc cref="DescriptionProperty"/>
    public string Description { get => (string)GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }

    /// <inheritdoc cref="SurfaceProperty"/>
    public CfSectionSurface Surface { get => (CfSectionSurface)GetValue(SurfaceProperty); set => SetValue(SurfaceProperty, value); }

    /// <inheritdoc cref="SpacingProperty"/>
    public CfSize? Spacing { get => (CfSize?)GetValue(SpacingProperty); set => SetValue(SpacingProperty, value); }

    /// <inheritdoc cref="LayoutProperty"/>
    public CfSectionLayout Layout { get => (CfSectionLayout)GetValue(LayoutProperty); set => SetValue(LayoutProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ((CfSplit)GetTemplateChild("Parts")).SideWidthFor = width => Math.Clamp(width / 4, 192, 352);
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Title);

    void Update()
    {
        if (GetTemplateChild("Parts") is not CfSplit parts) return;
        var title = (TextBlock)GetTemplateChild("TitleText");
        title.Text = Title;
        Cf.SetHeading(title, TitleLevel);
        Cf.SetHeadingSize(title, TitleSize);
        Show(title, Title);
        var eyebrow = (TextBlock)GetTemplateChild("EyebrowText");
        eyebrow.Text = Eyebrow.ToUpper(CultureInfo.CurrentCulture);
        AutomationProperties.SetName(eyebrow, Eyebrow);
        Show(eyebrow, Eyebrow);
        var description = (TextBlock)GetTemplateChild("DescriptionText");
        description.Text = Description;
        Show(description, Description);
        var header = (FrameworkElement)GetTemplateChild("Header");
        Show(header, Title + Eyebrow + Description);
        var side = Layout == CfSectionLayout.SideBySide;
        CfSplit.SetIsSide(header, side);
        parts.IsStacked = !side;
        VisualStateManager.GoToState(this, Surface.ToString(), false);
        if (Spacing is { } spacing)
        {
            var key = spacing switch { CfSize.Xs or CfSize.Sm => "CfSpace6", CfSize.Lg => "CfSpace16", _ => "CfSpace10" };
            this.SetResource(MarginProperty, key, value => new Thickness(0, (double)value, 0, (double)value));
        }
        else
        {
            this.ClearResource(MarginProperty);
        }

        static void Show(FrameworkElement element, string text) =>
            element.Visibility = text.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
    }
}
