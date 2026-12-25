using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Animation;

namespace Cofob.DesignSystem;

/// <summary>A marker line behind a word of a heading. The content is a TextBlock.</summary>
public sealed partial class CfBlueLine : ContentControl
{
    /// <summary>The line has the colors of a rainbow.</summary>
    public static readonly DependencyProperty IsRainbowProperty = DependencyProperty.Register(
        nameof(IsRainbow), typeof(bool), typeof(CfBlueLine), new(false, (target, _) => ((CfBlueLine)target).Update()));

    /// <summary>The line appears from left to right when the text is shown.</summary>
    public static readonly DependencyProperty IsAnimatedProperty =
        DependencyProperty.Register(nameof(IsAnimated), typeof(bool), typeof(CfBlueLine), new(false));

    /// <summary>Creates the line.</summary>
    public CfBlueLine()
    {
        DefaultStyleKey = typeof(CfBlueLine);
        SizeChanged += (_, args) =>
        {
            if (GetTemplateChild("Line") is not Border line) return;
            line.Width = Math.Min(args.NewSize.Width * 0.75, 288);
            line.Height = args.NewSize.Height / 2;
            line.CornerRadius = new(line.Height / 2);
        };
        Loaded += (_, _) =>
        {
            if (IsAnimated && CfRing.AnimationsEnabled) (GetTemplateChild("Show") as Storyboard)?.Begin();
        };
    }

    /// <inheritdoc cref="IsRainbowProperty"/>
    public bool IsRainbow { get => (bool)GetValue(IsRainbowProperty); set => SetValue(IsRainbowProperty, value); }

    /// <inheritdoc cref="IsAnimatedProperty"/>
    public bool IsAnimated { get => (bool)GetValue(IsAnimatedProperty); set => SetValue(IsAnimatedProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    void Update() => VisualStateManager.GoToState(this, IsRainbow ? "Rainbow" : "Marker", false);
}
