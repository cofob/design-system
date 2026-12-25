using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;
using Windows.UI.ViewManagement;

namespace Cofob.DesignSystem;

/// <summary>Gives a property the value of a theme resource from code, as ThemeResource does in XAML.</summary>
public static class CfResources
{
    /// <summary>
    /// The bindings of one element. The element keeps them itself. A table with the elements as keys loses them: the garbage
    /// collector removes the .NET object of an element that only the window uses, and the next one is another key.
    /// </summary>
    sealed class Bindings
    {
        public Dictionary<DependencyProperty, (string Key, Func<object, object>? Convert)> Values { get; } = [];
    }

    static readonly DependencyProperty bindingsProperty =
        DependencyProperty.RegisterAttached("Bindings", typeof(object), typeof(CfResources), new(null));

    static readonly AccessibilitySettings accessibility = new();

    /// <summary>Windows uses a contrast theme.</summary>
    internal static bool IsHighContrast => accessibility.HighContrast;

    /// <summary>Sets a brush of the tokens. It follows the color mode and the contrast themes.</summary>
    public static T SetBrush<T>(this T element, DependencyProperty property, CfColor color) where T : FrameworkElement =>
        element.SetResource(property, $"Cf{color}Brush");

    /// <summary>
    /// Sets a resource of the design system, such as <c>CfSpace4</c>. It follows the color mode and the density.
    /// </summary>
    public static T SetResource<T>(
        this T element, DependencyProperty property, string key, Func<object, object>? convert = null) where T : FrameworkElement
    {
        if (element.GetValue(bindingsProperty) is not Bindings bindings)
        {
            bindings = new();
            element.SetValue(bindingsProperty, bindings);
            element.ActualThemeChanged += (sender, _) => Update(sender);
            // Outside the tree, an element has the color mode of the application. This comes before its first frame.
            element.Loading += (sender, _) => Update(sender);
            element.Loaded += (sender, _) => Update((FrameworkElement)sender);
        }
        bindings.Values[property] = (key, convert);
        element.SetValue(property, Read(element, key, convert));
        return element;
    }

    /// <summary>Removes the resource and the value of the property.</summary>
    public static void ClearResource(this FrameworkElement element, DependencyProperty property)
    {
        if (element.GetValue(bindingsProperty) is Bindings bindings && bindings.Values.Remove(property)) element.ClearValue(property);
    }

    /// <summary>The current value of a resource for this element.</summary>
    public static object Find(FrameworkElement element, string key)
    {
        for (DependencyObject? parent = element; parent is not null; parent = VisualTreeHelper.GetParent(parent))
        {
            if (parent is FrameworkElement { Resources.MergedDictionaries: { Count: > 0 } merged }
                && merged.OfType<Cf.DensityResources>().FirstOrDefault() is { } density
                && density.MergedDictionaries[0].TryGetValue(key, out var own)) return own;
        }
        var theme = IsHighContrast ? "HighContrast" : element.ActualTheme == ElementTheme.Dark ? "Default" : "Light";
        foreach (var dictionary in CfTheme.Current.MergedDictionaries.Reverse())
        {
            if (dictionary.ThemeDictionaries.TryGetValue(theme, out var colors)
                && ((ResourceDictionary)colors).TryGetValue(key, out var color)) return color;
            if (dictionary.TryGetValue(key, out var value)) return value;
        }
        return Application.Current.Resources[key];
    }

    /// <summary>The current number of a resource for this element, such as <c>CfSpace4</c>.</summary>
    public static double Number(FrameworkElement element, string key) => (double)Find(element, key);

    static object Read(FrameworkElement element, string key, Func<object, object>? convert)
    {
        var value = Find(element, key);
        return convert is null ? value : convert(value);
    }

    static void Update(FrameworkElement element)
    {
        if (element.GetValue(bindingsProperty) is not Bindings bindings) return;
        foreach (var (property, (key, convert)) in bindings.Values.ToArray()) element.SetValue(property, Read(element, key, convert));
    }
}
