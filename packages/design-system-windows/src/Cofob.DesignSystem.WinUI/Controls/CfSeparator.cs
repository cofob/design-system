using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>A line between two parts.</summary>
public sealed partial class CfSeparator : Control
{
    /// <summary>The direction of the line.</summary>
    public static readonly DependencyProperty OrientationProperty = DependencyProperty.Register(
        nameof(Orientation), typeof(Orientation), typeof(CfSeparator),
        new(Orientation.Horizontal, (target, _) => ((CfSeparator)target).Update()));

    /// <summary>Hides the line from assistive technology.</summary>
    public static readonly DependencyProperty IsDecorativeProperty =
        DependencyProperty.Register(nameof(IsDecorative), typeof(bool), typeof(CfSeparator), new(false));

    /// <summary>Creates the line.</summary>
    public CfSeparator() => DefaultStyleKey = typeof(CfSeparator);

    /// <inheritdoc cref="OrientationProperty"/>
    public Orientation Orientation { get => (Orientation)GetValue(OrientationProperty); set => SetValue(OrientationProperty, value); }

    /// <inheritdoc cref="IsDecorativeProperty"/>
    public bool IsDecorative { get => (bool)GetValue(IsDecorativeProperty); set => SetValue(IsDecorativeProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    void Update() => VisualStateManager.GoToState(this, Orientation.ToString(), false);

    sealed partial class Peer(CfSeparator owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Separator;
        protected override AutomationOrientation GetOrientationCore() =>
            owner.Orientation == Orientation.Vertical ? AutomationOrientation.Vertical : AutomationOrientation.Horizontal;
        protected override bool IsControlElementCore() => !owner.IsDecorative;
        protected override bool IsContentElementCore() => false;
    }
}
