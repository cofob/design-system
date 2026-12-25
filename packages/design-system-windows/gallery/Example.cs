using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery;

/// <summary>A title and the example under it.</summary>
public sealed partial class Example : ContentControl
{
    public static readonly DependencyProperty TitleProperty =
        DependencyProperty.Register(nameof(Title), typeof(string), typeof(Example), new(""));

    public Example() => DefaultStyleKey = typeof(Example);

    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>A group, because two examples can have controls with the same name.</summary>
    sealed partial class Peer(Example owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Group;
        protected override string GetNameCore() => owner.Title;
    }
}
