using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>One or more colors with their name.</summary>
public sealed partial class CfSwatch : ContentControl
{
    /// <summary>The colors, such as <c>#8b5a2b, #facc15</c>.</summary>
    public static readonly DependencyProperty ColorsProperty = DependencyProperty.Register(
        nameof(Colors), typeof(string), typeof(CfSwatch), new("", (target, _) => ((CfSwatch)target).Update()));

    /// <summary>Creates the colors.</summary>
    public CfSwatch() => DefaultStyleKey = typeof(CfSwatch);

    /// <inheritdoc cref="ColorsProperty"/>
    public string Colors { get => (string)GetValue(ColorsProperty); set => SetValue(ColorsProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    void Update()
    {
        if (GetTemplateChild("Parts") is not StackPanel parts) return;
        parts.Children.Clear();
        foreach (var text in Colors.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
        {
            var color = new Border { Background = new SolidColorBrush((Windows.UI.Color)Microsoft.UI.Xaml.Markup.XamlBindingHelper.ConvertValue(typeof(Windows.UI.Color), text)) };
            foreach (var side in (DependencyProperty[])[WidthProperty, HeightProperty]) color.SetResource(side, "CfDensityScale", scale => 14 * (double)scale);
            parts.Children.Add(color);
        }
    }
}

/// <summary>The shape of a skeleton.</summary>
public enum CfSkeletonVariant
{
    /// <summary>A block, such as a picture.</summary>
    Rectangle,

    /// <summary>One line of text.</summary>
    Text,

    /// <summary>A circle, such as an avatar.</summary>
    Circle,
}

/// <summary>
/// A gray place for content that loads. Assistive technology does not see it, so give the parent a name such as "Loading".
/// </summary>
public sealed partial class CfSkeleton : Control
{
    /// <summary>The shape.</summary>
    public static readonly DependencyProperty VariantProperty = DependencyProperty.Register(
        nameof(Variant), typeof(CfSkeletonVariant), typeof(CfSkeleton), new(CfSkeletonVariant.Rectangle, (target, _) => ((CfSkeleton)target).Update()));

    readonly CfLoop loop;

    /// <summary>Creates the place.</summary>
    public CfSkeleton()
    {
        DefaultStyleKey = typeof(CfSkeleton);
        loop = new(this, () => GetTemplateChild("Root") is UIElement root ? CfLoop.Pulse(root, 0.72, 1.8) : null) { IsOn = true };
        SizeChanged += (_, _) => Update();
    }

    /// <inheritdoc cref="VariantProperty"/>
    public CfSkeletonVariant Variant { get => (CfSkeletonVariant)GetValue(VariantProperty); set => SetValue(VariantProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
        loop.Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer? OnCreateAutomationPeer() => null;

    void Update()
    {
        if (GetTemplateChild("Root") is not Border root) return;
        if (Variant != CfSkeletonVariant.Circle)
        {
            root.SetResource(Border.CornerRadiusProperty, "CfRadiusMd");
            return;
        }
        root.ClearResource(Border.CornerRadiusProperty);
        root.CornerRadius = new(ActualHeight / 2);
    }
}
