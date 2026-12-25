using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The header, the description, and the error of a ToggleSwitch with the template of WinUI.</summary>
public sealed partial class CfSwitchHeader : ContentControl
{
    ToggleSwitch? toggle;

    /// <summary>Creates the header.</summary>
    public CfSwitchHeader() => DefaultStyleKey = typeof(CfSwitchHeader);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (toggle is null)
        {
            DependencyObject? parent = this;
            while (parent is not null and not ToggleSwitch) parent = VisualTreeHelper.GetParent(parent);
            toggle = parent as ToggleSwitch;
            toggle?.RegisterPropertyChangedCallback(Cf.DescriptionProperty, (_, _) => Update());
            toggle?.RegisterPropertyChangedCallback(Cf.ErrorProperty, (_, _) => Update());
        }
        Update();
    }

    void Update()
    {
        if (toggle is null) return;
        ((CfFieldMessage)GetTemplateChild("Description")).Hint = Cf.GetDescription(toggle);
        ((CfFieldMessage)GetTemplateChild("Error")).Error = Cf.GetError(toggle);
    }
}
