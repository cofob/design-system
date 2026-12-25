using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>
/// A short text or a picture that looks as if a person put it on the page. Cf.Tone sets the color of a text. Muted is the
/// neutral one. AutomationProperties.Name is the text of a picture.
/// </summary>
public sealed partial class CfSticker : ContentControl, ICfLook
{
    /// <summary>The angle in degrees, from -6 to 6.</summary>
    public static readonly DependencyProperty AngleProperty = DependencyProperty.Register(
        nameof(Angle), typeof(double), typeof(CfSticker), new(-3d, (target, _) => ((CfSticker)target).UpdateLook()));

    /// <summary>A picture in place of a text.</summary>
    public static readonly DependencyProperty SourceProperty = DependencyProperty.Register(
        nameof(Source), typeof(ImageSource), typeof(CfSticker), new(null, (target, _) => ((CfSticker)target).UpdateLook()));

    /// <summary>Creates the sticker.</summary>
    public CfSticker()
    {
        DefaultStyleKey = typeof(CfSticker);
        // The padding of the style changes with the density.
        RegisterPropertyChangedCallback(PaddingProperty, (_, _) => UpdateLook());
    }

    /// <inheritdoc cref="AngleProperty"/>
    public double Angle { get => (double)GetValue(AngleProperty); set => SetValue(AngleProperty, value); }

    /// <inheritdoc cref="SourceProperty"/>
    public ImageSource? Source { get => (ImageSource?)GetValue(SourceProperty); set => SetValue(SourceProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        UpdateLook();
    }

    void ICfLook.UpdateLook() => UpdateLook();

    void UpdateLook()
    {
        if (GetTemplateChild("Root") is not Border root) return;
        ((RotateTransform)root.RenderTransform).Angle = Math.Clamp(Angle, -6, 6);
        var (text, surface, border) = Cf.GetTone(this) switch
        {
            CfTone.Muted or CfTone.Subtle => (CfColor.Text, CfColor.SurfaceMuted, CfColor.Border),
            CfTone.Default or CfTone.Accent or CfTone.Info => (CfColor.Accent, CfColor.AccentSoft, CfColor.InfoBorder),
            var tone => CfTones.Colors(tone),
        };
        this.SetBrush(ForegroundProperty, text).SetBrush(BorderBrushProperty, border);
        var picture = (Image)GetTemplateChild("Picture");
        picture.Source = Source;
        picture.Visibility = Source is null ? Visibility.Collapsed : Visibility.Visible;
        ((UIElement)GetTemplateChild("Presenter")).Visibility = Source is null ? Visibility.Visible : Visibility.Collapsed;
        if (Source is null)
        {
            this.SetBrush(BackgroundProperty, surface);
            root.ClearResource(WidthProperty);
            root.ClearResource(HeightProperty);
        }
        else
        {
            this.ClearResource(BackgroundProperty);
            root.SetResource(WidthProperty, "CfDensityScale", scale => 160 * (double)scale);
            root.SetResource(HeightProperty, "CfDensityScale", scale => 160 * (double)scale);
        }
        root.Padding = Source is null ? Padding : new(0);
        root.BorderThickness = Source is null ? BorderThickness : new(0);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfSticker owner) : FrameworkElementAutomationPeer(owner)
    {
        CfSticker Sticker => (CfSticker)Owner;

        protected override AutomationControlType GetAutomationControlTypeCore() =>
            Sticker.Source is null ? AutomationControlType.Text : AutomationControlType.Image;

        protected override string GetNameCore() =>
            AutomationProperties.GetName(Sticker) is { Length: > 0 } name ? name : Sticker.Content as string ?? "";

        protected override IList<AutomationPeer> GetChildrenCore() => Sticker.Content is string || Sticker.Source is not null ? new List<AutomationPeer>() : base.GetChildrenCore();
    }
}
