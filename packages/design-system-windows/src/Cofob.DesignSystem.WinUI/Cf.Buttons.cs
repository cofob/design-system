using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.DesignSystem;

public static partial class Cf
{
    /// <summary>
    /// A square button that has only an icon or a short text as its content. Set AutomationProperties.Name.
    /// </summary>
    public static readonly DependencyProperty IsIconOnlyProperty =
        Register("IsIconOnly", typeof(bool), false, (target, _) => ApplyStyle(target));

    /// <summary>A count over the corner of an icon button or a PersonPicture. True shows a dot.</summary>
    public static readonly DependencyProperty BadgeProperty = Register("Badge", typeof(object), null, (target, _) => UpdateBadge((Control)target));

    /// <summary>What the badge means, for assistive technology, such as "120 unread".</summary>
    public static readonly DependencyProperty BadgeLabelProperty =
        Register("BadgeLabel", typeof(string), "", (target, _) => UpdateBadge((Control)target));

#pragma warning disable CS1591 // The properties have the documentation.
    public static bool GetIsIconOnly(ButtonBase element) => (bool)element.GetValue(IsIconOnlyProperty);
    public static void SetIsIconOnly(ButtonBase element, bool value) => element.SetValue(IsIconOnlyProperty, value);
    public static object? GetBadge(Control element) => element.GetValue(BadgeProperty);
    public static void SetBadge(Control element, object? value) => element.SetValue(BadgeProperty, value);
    public static string GetBadgeLabel(Control element) => (string)element.GetValue(BadgeLabelProperty);
    public static void SetBadgeLabel(Control element, string? value) => element.SetValue(BadgeLabelProperty, value ?? "");
#pragma warning restore CS1591

    /// <summary>Assistive technology reads the status after the name.</summary>
    static void UpdateBadge(Control element)
    {
        var text = CfBadgeMark.Text(GetBadge(element));
        AutomationProperties.SetItemStatus(element, text is null ? "" : GetBadgeLabel(element) is { Length: > 0 } label ? label : text);
    }
}
