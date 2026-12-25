using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>Elements for the icons of emoji, reactions, and other data.</summary>
static class CfIcons
{
    /// <summary>
    /// Creates the element of an icon: a text such as an emoji, an ImageSource, an IconSource, or a function that creates an
    /// element. The key has the size of a text. One element can be only at one place, so data has no elements.
    /// </summary>
    public static UIElement? Create(object? icon, string sizeKey)
    {
        UIElement? element = icon switch
        {
            null => null,
            string text => new TextBlock
            {
                Text = text,
                FontFamily = new("Segoe UI Emoji"),
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
            }.SetResource(TextBlock.FontSizeProperty, sizeKey),
            ImageSource source => new Image { Source = source, Stretch = Stretch.Uniform },
            IconSource source => new Viewbox { Child = source.CreateIconElement() },
            Func<UIElement> create => create(),
            _ => throw new ArgumentException("An icon is a text, an ImageSource, an IconSource, or a function that creates an element."),
        };
        // The label is the name.
        if (element is not null) AutomationProperties.SetAccessibilityView(element, AccessibilityView.Raw);
        return element;
    }
}
