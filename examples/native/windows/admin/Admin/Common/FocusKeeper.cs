using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace Cofob.Admin.UI;

/// <summary>Keeps the focus in a part of a page that is created again.</summary>
static class FocusKeeper
{
    /// <summary>The name of the element with the focus, or null if the focus is outside of the root.</summary>
    public static string? NameIn(FrameworkElement root)
    {
        if (root.XamlRoot is null || FocusManager.GetFocusedElement(root.XamlRoot) is not FrameworkElement focused) return null;
        for (DependencyObject? parent = focused; parent is not null; parent = VisualTreeHelper.GetParent(parent)) if (parent == root) return NameOf(focused);
        return null;
    }

    /// <summary>Moves the focus to the element with the same name, or to the first one.</summary>
    public static void Return(FrameworkElement root, string name)
    {
        root.UpdateLayout();
        var target = name.Length == 0 ? null : Controls(root).FirstOrDefault(control => control.IsTabStop && control.IsEnabled && NameOf(control) == name);
        (target ?? FocusManager.FindFirstFocusableElement(root) as Control)?.Focus(FocusState.Programmatic);
    }

    static string NameOf(FrameworkElement element) => AutomationProperties.GetName(element) is { Length: > 0 } name ? name
        : element is ContentControl { Content: string text } ? text : "";

    public static IEnumerable<Control> Controls(DependencyObject root)
    {
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            var child = VisualTreeHelper.GetChild(root, index);
            if (child is Control control) yield return control;
            foreach (var inner in Controls(child)) yield return inner;
        }
    }
}
