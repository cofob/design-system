using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>
/// A picture with round corners that has the width of its parent. AutomationProperties.Name is its text for assistive
/// technology.
/// </summary>
public sealed partial class CfImage : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfImage), new(value, (target, _) => ((CfImage)target).Update()));

    /// <summary>The picture. A BitmapImage with a DecodePixelWidth needs less memory.</summary>
    public static readonly DependencyProperty SourceProperty = Register(nameof(Source), typeof(ImageSource), null);

    /// <summary>The picture of the dark theme.</summary>
    public static readonly DependencyProperty DarkSourceProperty = Register(nameof(DarkSource), typeof(ImageSource), null);

    /// <summary>A text under the picture.</summary>
    public static readonly DependencyProperty CaptionProperty = Register(nameof(Caption), typeof(string), "");

    /// <summary>The width divided by the height. Without it the picture has its own height.</summary>
    public static readonly DependencyProperty AspectRatioProperty = Register(nameof(AspectRatio), typeof(double), double.NaN);

    /// <summary>How the picture fills the place of AspectRatio.</summary>
    public static readonly DependencyProperty StretchProperty = Register(nameof(Stretch), typeof(Stretch), Stretch.UniformToFill);

    /// <summary>Creates the picture.</summary>
    public CfImage()
    {
        DefaultStyleKey = typeof(CfImage);
        ActualThemeChanged += (_, _) => Update();
    }

    /// <inheritdoc cref="SourceProperty"/>
    public ImageSource? Source { get => (ImageSource?)GetValue(SourceProperty); set => SetValue(SourceProperty, value); }

    /// <inheritdoc cref="DarkSourceProperty"/>
    public ImageSource? DarkSource { get => (ImageSource?)GetValue(DarkSourceProperty); set => SetValue(DarkSourceProperty, value); }

    /// <inheritdoc cref="CaptionProperty"/>
    public string Caption { get => (string)GetValue(CaptionProperty); set => SetValue(CaptionProperty, value); }

    /// <inheritdoc cref="AspectRatioProperty"/>
    public double AspectRatio { get => (double)GetValue(AspectRatioProperty); set => SetValue(AspectRatioProperty, value); }

    /// <inheritdoc cref="StretchProperty"/>
    public Stretch Stretch { get => (Stretch)GetValue(StretchProperty); set => SetValue(StretchProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        if (GetTemplateChild("Media") is FrameworkElement media)
        {
            media.Height = AspectRatio > 0 && double.IsFinite(available.Width) ? available.Width / AspectRatio : double.NaN;
        }
        return base.MeasureOverride(available);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Caption, AutomationControlType.Image);

    void Update()
    {
        if (GetTemplateChild("Picture") is not Image picture) return;
        picture.Source = ActualTheme == ElementTheme.Dark ? DarkSource ?? Source : Source;
        picture.Stretch = AspectRatio > 0 ? Stretch : Stretch.Uniform;
        var caption = (TextBlock)GetTemplateChild("CaptionText");
        caption.Text = Caption;
        caption.Visibility = Caption.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        InvalidateMeasure();
    }
}
