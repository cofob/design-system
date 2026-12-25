using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;

namespace Cofob.DesignSystem;

/// <summary>An edge of the window.</summary>
public enum CfSide
{
    /// <summary>The right edge. It is the left one if the text goes from right to left.</summary>
    Right,

    /// <summary>The left edge. It is the right one if the text goes from right to left.</summary>
    Left,

    /// <summary>The top edge.</summary>
    Top,

    /// <summary>The bottom edge.</summary>
    Bottom,
}

/// <summary>A dialog at an edge of the window. A click next to it closes it.</summary>
public sealed partial class CfDrawer : ContentDialog
{
    /// <summary>The edge of the window.</summary>
    public static readonly DependencyProperty SideProperty = DependencyProperty.Register(
        nameof(Side), typeof(object), typeof(CfDrawer), new(null, (target, _) => ((CfDrawer)target).Place()));

    Border? surface;
    XamlRoot? root;

    /// <summary>Creates the drawer.</summary>
    public CfDrawer()
    {
        Cf.SetCloseLabel(this, "Close drawer");
        PrimaryButtonStyle = (Style)Application.Current.Resources["CfButtonPrimaryMdStyle"];
        SecondaryButtonStyle = CloseButtonStyle = (Style)Application.Current.Resources["CfButtonSecondaryMdStyle"];
        Opened += (_, _) =>
        {
            root = XamlRoot;
            root.Changed += OnRootChanged;
            Place();
            Slide();
        };
        Closed += (_, _) => root?.Changed -= OnRootChanged;
    }

    /// <summary>The edge of the window.</summary>
    public CfSide Side { get => (CfSide)(GetValue(SideProperty) ?? CfSide.Right); set => SetValue(SideProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        // WinUI takes these parts out of the template.
        surface = (Border)GetTemplateChild("BackgroundElement");
        var smoke = (UIElement?)GetTemplateChild("SmokeLayerBackground");
        smoke?.Tapped += (_, _) => Hide();
        base.OnApplyTemplate();
        Place();
    }

    void OnRootChanged(XamlRoot sender, XamlRootChangedEventArgs args) => Place();

    void Place()
    {
        if (surface is null) return;
        var size = XamlRoot?.Size ?? new(double.PositiveInfinity, double.PositiveInfinity);
        var line = Side is CfSide.Top or CfSide.Bottom;
        surface.Width = line ? double.NaN : Math.Min(size.Width * 0.9, 448);
        surface.Height = line ? Math.Min(size.Height * 0.7, 512) : double.NaN;
        (surface.HorizontalAlignment, surface.VerticalAlignment, surface.BorderThickness) = Side switch
        {
            CfSide.Left => (HorizontalAlignment.Left, VerticalAlignment.Stretch, new Thickness(0, 0, 1, 0)),
            CfSide.Top => (HorizontalAlignment.Stretch, VerticalAlignment.Top, new Thickness(0, 0, 0, 1)),
            CfSide.Bottom => (HorizontalAlignment.Stretch, VerticalAlignment.Bottom, new Thickness(0, 1, 0, 0)),
            _ => (HorizontalAlignment.Right, VerticalAlignment.Stretch, new Thickness(1, 0, 0, 0)),
        };
    }

    void Slide()
    {
        if (surface is null || !CfRing.AnimationsEnabled) return;
        var way = CfResources.Number(this, "CfSpace8") * (Side is CfSide.Left or CfSide.Top ? -1 : 1);
        var animation = new DoubleAnimation
        {
            From = way,
            To = 0,
            Duration = TimeSpan.FromMilliseconds(250),
            EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut },
        };
        Storyboard.SetTarget(animation, (TranslateTransform)surface.RenderTransform);
        Storyboard.SetTargetProperty(animation, Side is CfSide.Top or CfSide.Bottom ? "Y" : "X");
        new Storyboard { Children = { animation } }.Begin();
    }
}
