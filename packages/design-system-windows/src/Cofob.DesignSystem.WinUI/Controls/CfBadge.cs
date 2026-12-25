using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;
using Microsoft.UI.Xaml.Shapes;

namespace Cofob.DesignSystem;

/// <summary>The surface of a badge.</summary>
public enum CfBadgeVariant
{
    /// <summary>A light surface.</summary>
    Soft,

    /// <summary>A surface with the full color.</summary>
    Solid,

    /// <summary>Only a border.</summary>
    Outline,
}

/// <summary>The common part of a badge and a tag: a short text on a round surface.</summary>
public abstract partial class CfPill : ContentControl, ICfLook
{
    /// <summary>Creates the control.</summary>
    protected CfPill()
    {
        ActualThemeChanged += (_, _) => UpdateLook();
        Loaded += (_, _) => UpdateLook();
        // WinUI draws an ellipse if the radius is larger than half of the height.
        SizeChanged += (_, args) => CornerRadius = new(Math.Min(args.NewSize.Width, args.NewSize.Height) / 2);
    }

    /// <summary>The parts of the space of 4 between the side and the text, for the tag and the badge.</summary>
    private protected abstract (double Inline, double Block) Space(CfSize size);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        UpdateLook();
    }

    void ICfLook.UpdateLook() => UpdateLook();

    private protected virtual void UpdateLook()
    {
        var size = Cf.GetSize(this);
        var small = size is CfSize.Xs or CfSize.Sm;
        this.SetResource(FontSizeProperty, size == CfSize.Lg ? "CfFontSm" : "CfFontXs", font => small ? 11d : font);
        var (inline, block) = Space(size);
        this.SetResource(PaddingProperty, "CfSpace1", space => new Thickness((double)space * inline, (double)space * block, (double)space * inline, (double)space * block));
        BorderThickness = new(CfResources.IsHighContrast ? 1 : 0);
        this.SetBrush(BorderBrushProperty, CfColor.Border);
        var (text, surface, _) = CfTones.Colors(Cf.GetTone(this));
        this.SetBrush(ForegroundProperty, text).SetBrush(BackgroundProperty, surface);
        if (GetTemplateChild("Presenter") is ContentPresenter presenter) presenter.LineHeight = Math.Round(FontSize * 1.25, 2);
    }
}

/// <summary>A short status or a count next to a text. Cf.Tone and Cf.Size set the color and the size.</summary>
public sealed partial class CfBadge : CfPill
{
    /// <summary>The surface.</summary>
    public static readonly DependencyProperty VariantProperty = DependencyProperty.Register(
        nameof(Variant), typeof(CfBadgeVariant), typeof(CfBadge), new(CfBadgeVariant.Soft, (target, _) => ((CfBadge)target).UpdateLook()));

    /// <summary>Creates the badge.</summary>
    public CfBadge() => DefaultStyleKey = typeof(CfBadge);

    /// <inheritdoc cref="VariantProperty"/>
    public CfBadgeVariant Variant { get => (CfBadgeVariant)GetValue(VariantProperty); set => SetValue(VariantProperty, value); }

    private protected override (double, double) Space(CfSize size) => size switch
    {
        CfSize.Xs or CfSize.Sm => (1.5, 0.5),
        CfSize.Lg => (3, 1.5),
        _ => (2, 1),
    };

    private protected override void UpdateLook()
    {
        base.UpdateLook();
        var tone = Cf.GetTone(this);
        var color = tone is CfTone.Default or CfTone.Muted or CfTone.Subtle ? CfColor.TextStrong : CfTones.Colors(tone).Text;
        if (Variant == CfBadgeVariant.Solid)
        {
            this.SetBrush(BackgroundProperty, color);
            this.SetBrush(ForegroundProperty, tone == CfTone.Accent ? CfColor.AccentContrast : CfColor.Canvas);
        }
        else if (Variant == CfBadgeVariant.Outline)
        {
            this.ClearResource(BackgroundProperty);
            Background = null;
            this.SetBrush(BorderBrushProperty, CfTones.Colors(tone).Text);
            BorderThickness = new(1);
        }
    }
}

/// <summary>A keyword of an item. A person can remove it. Cf.Tone and Cf.Size set the color and the size.</summary>
public sealed partial class CfTag : CfPill
{
    /// <summary>Shows the button that removes the tag.</summary>
    public static readonly DependencyProperty IsRemovableProperty = DependencyProperty.Register(
        nameof(IsRemovable), typeof(bool), typeof(CfTag), new(false, (target, _) => ((CfTag)target).UpdateLook()));

    /// <summary>The name of the button, such as "Remove layout".</summary>
    public static readonly DependencyProperty RemoveLabelProperty = DependencyProperty.Register(
        nameof(RemoveLabel), typeof(string), typeof(CfTag), new("Remove", (target, _) => ((CfTag)target).UpdateLook()));

    /// <summary>Creates the tag.</summary>
    public CfTag() => DefaultStyleKey = typeof(CfTag);

    /// <summary>A person pressed the button. The application removes the tag.</summary>
    public event EventHandler? Removed;

    /// <inheritdoc cref="IsRemovableProperty"/>
    public bool IsRemovable { get => (bool)GetValue(IsRemovableProperty); set => SetValue(IsRemovableProperty, value); }

    /// <inheritdoc cref="RemoveLabelProperty"/>
    public string RemoveLabel { get => (string)GetValue(RemoveLabelProperty); set => SetValue(RemoveLabelProperty, value); }

    private protected override (double, double) Space(CfSize size) => size switch
    {
        CfSize.Xs or CfSize.Sm => (1.5, 0.5),
        CfSize.Lg => (3, 1.5),
        _ => (2, 0.5),
    };

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ((Button)GetTemplateChild("Remove")).Click += (_, _) => Removed?.Invoke(this, EventArgs.Empty);
    }

    private protected override void UpdateLook()
    {
        base.UpdateLook();
        if (GetTemplateChild("Remove") is not Button remove) return;
        remove.Visibility = IsRemovable ? Visibility.Visible : Visibility.Collapsed;
        AutomationProperties.SetName(remove, RemoveLabel);
    }
}

/// <summary>A colored dot and the text of a state. Cf.Tone sets the color of the dot.</summary>
public sealed partial class CfStatusIndicator : ContentControl, ICfLook
{
    /// <summary>Shows a slow pulse around the dot.</summary>
    public static readonly DependencyProperty IsAnimatedProperty = DependencyProperty.Register(
        nameof(IsAnimated), typeof(bool), typeof(CfStatusIndicator), new(false, (target, args) => ((CfStatusIndicator)target).loop.IsOn = (bool)args.NewValue));

    readonly CfLoop loop;

    /// <summary>Creates the indicator.</summary>
    public CfStatusIndicator()
    {
        DefaultStyleKey = typeof(CfStatusIndicator);
        loop = new(this, Pulse);
        RegisterPropertyChangedCallback(FontSizeProperty, (_, _) => UpdateLook());
        Loaded += (_, _) => UpdateLook();
    }

    /// <inheritdoc cref="IsAnimatedProperty"/>
    public bool IsAnimated { get => (bool)GetValue(IsAnimatedProperty); set => SetValue(IsAnimatedProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        UpdateLook();
        loop.Update();
    }

    void ICfLook.UpdateLook() => UpdateLook();

    void UpdateLook()
    {
        if (GetTemplateChild("Dot") is not Ellipse dot) return;
        var tone = Cf.GetTone(this);
        var color = tone is CfTone.Default or CfTone.Muted or CfTone.Subtle ? CfColor.TextSubtle : CfTones.Colors(tone).Text;
        var line = ((ContentPresenter)GetTemplateChild("Presenter")).LineHeight = FontSize * 1.6;
        var size = Math.Round(FontSize * 0.625, 2);
        foreach (var circle in (Ellipse[])[dot, (Ellipse)GetTemplateChild("Ring")])
        {
            circle.SetBrush(Shape.FillProperty, color);
            circle.Width = circle.Height = size;
            circle.Margin = new(0, (line - size) / 2, FontSize * 0.5, 0);
        }
    }

    Storyboard? Pulse()
    {
        if (GetTemplateChild("Ring") is not Ellipse { RenderTransform: ScaleTransform scale } ring) return null;
        var storyboard = new Storyboard();
        CfLoop.Add(storyboard, ring, "Opacity", (0, 0.5), (1.68, 0), (2.4, 0));
        CfLoop.Add(storyboard, scale, "ScaleX", (0, 1), (1.68, 2.2), (2.4, 2.2));
        CfLoop.Add(storyboard, scale, "ScaleY", (0, 1), (1.68, 2.2), (2.4, 2.2));
        return storyboard;
    }
}
