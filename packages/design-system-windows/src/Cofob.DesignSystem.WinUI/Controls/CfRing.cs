using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Animation;
using Windows.UI.ViewManagement;

namespace Cofob.DesignSystem;

/// <summary>The turning ring of a button and of a ProgressRing. The templates use it.</summary>
public sealed partial class CfRing : Control
{
    static readonly UISettings settings = new();

    /// <summary>Tests turn the animation off to get the same picture each time.</summary>
    internal static bool AnimationsEnabled { get; set; } = settings.AnimationsEnabled;

    /// <summary>Shows the ring.</summary>
    public static readonly DependencyProperty IsActiveProperty = DependencyProperty.Register(
        nameof(IsActive), typeof(bool), typeof(CfRing), new(true, (target, _) => ((CfRing)target).Update()));

    /// <summary>Creates the ring.</summary>
    public CfRing()
    {
        DefaultStyleKey = typeof(CfRing);
        Loaded += (_, _) => Update();
        Unloaded += (_, _) => (GetTemplateChild("Spin") as Storyboard)?.Stop();
    }

    /// <inheritdoc cref="IsActiveProperty"/>
    public bool IsActive { get => (bool)GetValue(IsActiveProperty); set => SetValue(IsActiveProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    void Update()
    {
        Visibility = IsActive ? Visibility.Visible : Visibility.Collapsed;
        if (GetTemplateChild("Spin") is not Storyboard spin) return;
        if (IsActive && AnimationsEnabled) spin.Begin();
        else spin.Stop();
    }
}
