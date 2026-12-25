using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery;

/// <summary>A title, the example under it, and its code.</summary>
public sealed partial class Example : ContentControl
{
    public static readonly DependencyProperty TitleProperty =
        DependencyProperty.Register(nameof(Title), typeof(string), typeof(Example), new(""));

    public Example() => DefaultStyleKey = typeof(Example);

    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }

    /// <summary>The code under the example.</summary>
    public UIElement? Code { get; set; }

    /// <summary>The title is under the title "Examples".</summary>
    public bool IsInDocumentation { get; set; }

    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (Code is not null) ((StackPanel)GetTemplateChild("Parts")).Children.Add(Code);
        if (!IsInDocumentation) return;
        var title = (TextBlock)GetTemplateChild("TitleText");
        AutomationProperties.SetHeadingLevel(title, AutomationHeadingLevel.Level3);
        title.SetResource(TextBlock.FontSizeProperty, "CfFontLg");
    }

    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>A group, because two examples can have controls with the same name.</summary>
    sealed partial class Peer(Example owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Group;
        protected override string GetNameCore() => owner.Title;
    }
}
