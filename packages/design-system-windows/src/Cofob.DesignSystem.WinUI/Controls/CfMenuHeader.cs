using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>The label of a group in a MenuFlyout. A person cannot select it.</summary>
public sealed partial class CfMenuHeader : MenuFlyoutSeparator
{
    /// <summary>The label.</summary>
    public static readonly DependencyProperty TextProperty =
        DependencyProperty.Register(nameof(Text), typeof(string), typeof(CfMenuHeader), new(""));

    /// <summary>Creates the label.</summary>
    public CfMenuHeader() => DefaultStyleKey = typeof(CfMenuHeader);

    /// <summary>The label.</summary>
    public string Text { get => (string)GetValue(TextProperty); set => SetValue(TextProperty, value); }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    sealed partial class Peer(CfMenuHeader owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Text;
        protected override string GetNameCore() => owner.Text;
        protected override IList<AutomationPeer> GetChildrenCore() => [];
    }
}
