using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The hint or the error of a field. It describes the field for assistive technology.</summary>
public sealed partial class CfFieldMessage : ContentControl
{
    /// <summary>Shown while there is no error.</summary>
    public static readonly DependencyProperty HintProperty = DependencyProperty.Register(
        nameof(Hint), typeof(object), typeof(CfFieldMessage), new(null, (target, _) => ((CfFieldMessage)target).Update(false)));

    /// <summary>Replaces the hint. A new error is announced.</summary>
    public static readonly DependencyProperty ErrorProperty = DependencyProperty.Register(
        nameof(Error), typeof(string), typeof(CfFieldMessage), new("", (target, _) => ((CfFieldMessage)target).Update(true)));

    /// <summary>Creates the message.</summary>
    public CfFieldMessage()
    {
        DefaultStyleKey = typeof(CfFieldMessage);
        Update(false);
        Loaded += (_, _) => Describe();
    }

    /// <inheritdoc cref="HintProperty"/>
    public object? Hint { get => GetValue(HintProperty); set => SetValue(HintProperty, value); }

    /// <inheritdoc cref="ErrorProperty"/>
    public string? Error { get => (string?)GetValue(ErrorProperty); set => SetValue(ErrorProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update(false);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    void Update(bool announce)
    {
        var hasError = !string.IsNullOrEmpty(Error);
        Content = hasError ? Error : Hint;
        Visibility = Content is null or "" ? Visibility.Collapsed : Visibility.Visible;
        AutomationProperties.SetLiveSetting(this, hasError ? AutomationLiveSetting.Assertive : AutomationLiveSetting.Off);
        VisualStateManager.GoToState(this, hasError ? "HasError" : "NoError", false);
        if (announce && hasError && IsLoaded)
        {
            FrameworkElementAutomationPeer.CreatePeerForElement(this).RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);
        }
    }

    void Describe()
    {
        DependencyObject? parent = this;
        // The parts of a template are not elements for assistive technology.
        while (parent is not null and not Control || parent is CfFieldMessage or CfFieldFrame or CfSwitchHeader or CfChoiceContent)
        {
            parent = VisualTreeHelper.GetParent(parent);
        }
        if (parent is null) return;
        var described = AutomationProperties.GetDescribedBy(parent);
        if (!described.Contains(this)) described.Add(this);
    }

    sealed partial class Peer(CfFieldMessage owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Text;
        protected override string GetClassNameCore() => nameof(CfFieldMessage);
        protected override string GetNameCore() => owner.Content as string ?? base.GetNameCore();
        protected override IList<AutomationPeer> GetChildrenCore() => [];
    }
}
