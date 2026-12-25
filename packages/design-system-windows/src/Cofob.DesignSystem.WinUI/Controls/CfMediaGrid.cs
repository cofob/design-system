using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>How a <see cref="CfMediaGrid"/> shows its pictures.</summary>
public enum CfMediaGridVariant
{
    /// <summary>All of each picture, in one or two columns.</summary>
    Fit,

    /// <summary>Many small squares.</summary>
    Tiles,
}

/// <summary>Pictures and other media next to each other. Its children are CfMediaGridItem.</summary>
public sealed partial class CfMediaGrid : Panel
{
    /// <summary>The size and the shape of the pictures.</summary>
    public static readonly DependencyProperty VariantProperty = DependencyProperty.Register(
        nameof(Variant), typeof(CfMediaGridVariant), typeof(CfMediaGrid), new(CfMediaGridVariant.Fit, Invalidate));

    /// <summary>The smallest width of a tile.</summary>
    public static readonly DependencyProperty MinTileWidthProperty = DependencyProperty.Register(
        nameof(MinTileWidth), typeof(double), typeof(CfMediaGrid), new(112d, Invalidate));

    /// <inheritdoc cref="VariantProperty"/>
    public CfMediaGridVariant Variant { get => (CfMediaGridVariant)GetValue(VariantProperty); set => SetValue(VariantProperty, value); }

    /// <inheritdoc cref="MinTileWidthProperty"/>
    public double MinTileWidth { get => (double)GetValue(MinTileWidthProperty); set => SetValue(MinTileWidthProperty, value); }

    static void Invalidate(DependencyObject target, DependencyPropertyChangedEventArgs args) => ((UIElement)target).InvalidateMeasure();

    double Space => CfResources.Number(this, Variant == CfMediaGridVariant.Tiles ? "CfSpace1" : "CfSpace2");

    int Columns(double width) => Variant == CfMediaGridVariant.Tiles
        ? Math.Max(1, (int)((width + Space) / (Math.Max(1, MinTileWidth) + Space)))
        : width >= 560 ? 2 : 1;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        if (double.IsInfinity(available.Width)) available.Width = 560;
        var (columns, space) = (Columns(available.Width), Space);
        var width = Math.Max(0, (available.Width - space * (columns - 1)) / columns);
        foreach (var child in Children)
        {
            if (child is CfMediaGridItem item) item.IsTile = Variant == CfMediaGridVariant.Tiles;
            child.Measure(new(width, double.PositiveInfinity));
        }
        var rows = Children.Chunk(columns).ToArray();
        return new(available.Width, rows.Sum(RowHeight) + space * Math.Max(0, rows.Length - 1));
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var (columns, space) = (Columns(size.Width), Space);
        var width = Math.Max(0, (size.Width - space * (columns - 1)) / columns);
        double top = 0;
        foreach (var row in Children.Chunk(columns))
        {
            for (var index = 0; index < row.Length; index++) row[index].Arrange(new(index * (width + space), top, width, row[index].DesiredSize.Height));
            top += RowHeight(row) + space;
        }
        return size;
    }

    static double RowHeight(UIElement[] row) => row.Max(child => child.DesiredSize.Height);
}

/// <summary>
/// A picture of a <see cref="CfMediaGrid"/>, or a video or another element as its Content. AutomationProperties.Name is the
/// text of the picture for assistive technology.
/// </summary>
public sealed partial class CfMediaGridItem : Button
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfMediaGridItem), new(value, (target, _) => ((CfMediaGridItem)target).Update()));

    /// <summary>The picture.</summary>
    public static readonly DependencyProperty SourceProperty = Register(nameof(Source), typeof(ImageSource), null);

    /// <summary>A text under the picture. A tile does not show it.</summary>
    public static readonly DependencyProperty CaptionProperty = Register(nameof(Caption), typeof(string), "");

    /// <summary>The picture is a button with Click or Command, for example to open a CfLightbox.</summary>
    public static readonly DependencyProperty IsClickEnabledProperty = Register(nameof(IsClickEnabled), typeof(bool), false);

    /// <summary>Creates the picture.</summary>
    public CfMediaGridItem()
    {
        DefaultStyleKey = typeof(CfMediaGridItem);
        IsTabStop = false;
    }

    /// <inheritdoc cref="SourceProperty"/>
    public ImageSource? Source { get => (ImageSource?)GetValue(SourceProperty); set => SetValue(SourceProperty, value); }

    /// <inheritdoc cref="CaptionProperty"/>
    public string Caption { get => (string)GetValue(CaptionProperty); set => SetValue(CaptionProperty, value); }

    /// <inheritdoc cref="IsClickEnabledProperty"/>
    public bool IsClickEnabled { get => (bool)GetValue(IsClickEnabledProperty); set => SetValue(IsClickEnabledProperty, value); }

    internal bool IsTile
    {
        get;
        set
        {
            if (field == value) return;
            field = value;
            Update();
        }
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        if (GetTemplateChild("Frame") is FrameworkElement frame) frame.Height = IsTile && double.IsFinite(available.Width) ? available.Width : double.NaN;
        return base.MeasureOverride(available);
    }

    void Update()
    {
        IsTabStop = IsClickEnabled;
        if (GetTemplateChild("Picture") is not Image picture) return;
        picture.Source = Source;
        picture.Stretch = IsTile ? Stretch.UniformToFill : Stretch.Uniform;
        if (IsTile) picture.MaxHeight = double.PositiveInfinity;
        else picture.SetResource(MaxHeightProperty, "CfDensityScale", scale => 416 * (double)scale);
        ((Grid)GetTemplateChild("Frame")).SetResource(Grid.CornerRadiusProperty, IsTile ? "CfRadiusMd" : "CfRadiusLg");
        ((Border)GetTemplateChild("Line")).Visibility = IsTile ? Visibility.Collapsed : Visibility.Visible;
        var caption = (TextBlock)GetTemplateChild("CaptionText");
        caption.Text = Caption;
        caption.Visibility = Caption.Length > 0 && !IsTile ? Visibility.Visible : Visibility.Collapsed;
        InvalidateMeasure();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfMediaGridItem owner) : ButtonAutomationPeer(owner)
    {
        protected override string GetNameCore() => AutomationProperties.GetName(owner) is { Length: > 0 } name ? name : owner.Caption;

        protected override string GetClassNameCore() => nameof(CfMediaGridItem);

        protected override AutomationControlType GetAutomationControlTypeCore() =>
            owner.IsClickEnabled ? AutomationControlType.Button : owner.Source is null ? AutomationControlType.Group : AutomationControlType.Image;

        protected override object? GetPatternCore(PatternInterface pattern) =>
            pattern == PatternInterface.Invoke && !owner.IsClickEnabled ? null : base.GetPatternCore(pattern);
    }
}
