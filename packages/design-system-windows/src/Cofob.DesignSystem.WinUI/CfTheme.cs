using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The look of the controls.</summary>
public enum CfStyle
{
    /// <summary>The look of cofob.dev.</summary>
    Cofob,

    /// <summary>The Windows look with the colors, the font, and the sizes of the design system.</summary>
    System,
}

/// <summary>The sizes and spaces of the controls.</summary>
public enum CfDensity
{
    /// <summary>The sizes of the web. The medium control is 40 high.</summary>
    Comfortable,

    /// <summary>The sizes of Windows. The medium control is 32 high.</summary>
    Compact,

    /// <summary>The smallest sizes. The medium control is 24 high.</summary>
    Dense,
}

/// <summary>The colors of the windows.</summary>
public enum CfColorMode
{
    /// <summary>The color mode of Windows.</summary>
    System,

    /// <summary>Light colors.</summary>
    Light,

    /// <summary>Dark colors.</summary>
    Dark,
}

/// <summary>
/// The resources of the design system. Add it to the resources of the application after
/// <c>XamlControlsResources</c>. Set <see cref="Style"/> before the first window opens.
/// </summary>
public sealed partial class CfTheme : ResourceDictionary
{
    static CfTheme? current;
    readonly List<Window> windows = [];

    /// <summary>The theme of the application.</summary>
    public static CfTheme Current => current ?? throw new InvalidOperationException("Add CfTheme to the resources of the application.");

    /// <summary>Loads the resources.</summary>
    public CfTheme()
    {
        current = this;
        MergedDictionaries.Add(Load("Tokens"));
        MergedDictionaries.Add(Load("SystemColors"));
        MergedDictionaries.Add(Load($"Density.{Density}"));
        MergedDictionaries.Add(Load("Common"));
        MergedDictionaries.Add(Load("Fields"));
        MergedDictionaries.Add(Load($"Style.{Style}"));
        MergedDictionaries.Add(Load($"Buttons.{Style}"));
    }

    /// <summary>The look of the controls. A change has no effect on controls that are loaded.</summary>
    public CfStyle Style
    {
        get;
        set
        {
            if (field == value) return;
            field = value;
            MergedDictionaries[5] = Load($"Style.{value}");
            MergedDictionaries[6] = Load($"Buttons.{value}");
        }
    }

    /// <summary>The sizes and spaces of all windows.</summary>
    public CfDensity Density
    {
        get;
        set
        {
            if (field == value) return;
            field = value;
            MergedDictionaries[2] = Load($"Density.{value}");
            foreach (var window in windows) Refresh(window.Content as FrameworkElement);
            // The settings of an application can be in a dialog, which is not in the content of the window.
            if (Cf.OpenDialog is { } dialog && Cf.GetDensity(dialog) is null) Refresh(dialog);
        }
    } = CfDensity.Compact;

    /// <summary>The colors of the windows that were given to <see cref="Register"/>.</summary>
    public CfColorMode ColorMode
    {
        get;
        set
        {
            if (field == value) return;
            field = value;
            foreach (var window in windows) ApplyColorMode(window);
            ColorModeChanged?.Invoke(this, value);
        }
    }

    /// <summary>The color mode changed. An application can save it here and set it at the next start.</summary>
    public event EventHandler<CfColorMode>? ColorModeChanged;

    /// <summary>
    /// Makes the window follow <see cref="ColorMode"/> and <see cref="Density"/>, and lets Escape close a ToolTip. Call it after
    /// you set the content.
    /// </summary>
    public void Register(Window window)
    {
        if (!windows.Contains(window))
        {
            windows.Add(window);
            window.Closed += (_, _) => windows.Remove(window);
        }
        if (window.Content is { } root)
        {
            root.PreviewKeyDown -= CloseToolTip;
            root.PreviewKeyDown += CloseToolTip;
        }
        ApplyColorMode(window);
    }

    /// <summary>A ToolTip of WinUI has no key that closes it, but it can cover the content that a person reads.</summary>
    static void CloseToolTip(object sender, KeyRoutedEventArgs args)
    {
        if (args.Key != Windows.System.VirtualKey.Escape) return;
        foreach (var popup in VisualTreeHelper.GetOpenPopupsForXamlRoot(((UIElement)sender).XamlRoot))
        {
            if (popup.Child is not ToolTip { IsOpen: true } tip) continue;
            tip.IsOpen = false;
            // The same press does not close a dialog.
            args.Handled = true;
        }
    }

    internal static ResourceDictionary Load(string name) =>
        new() { Source = new($"ms-appx:///Cofob.DesignSystem.WinUI/Themes/{name}.xaml") };

    /// <summary>Theme resources are read again only when the theme changes.</summary>
    internal static void Refresh(FrameworkElement? element)
    {
        if (element is null) return;
        var theme = element.RequestedTheme;
        element.RequestedTheme = element.ActualTheme == ElementTheme.Dark ? ElementTheme.Light : ElementTheme.Dark;
        element.RequestedTheme = theme;
    }

    void ApplyColorMode(Window window)
    {
        if (window.Content is FrameworkElement content)
        {
            content.RequestedTheme = ColorMode switch
            {
                CfColorMode.Light => ElementTheme.Light,
                CfColorMode.Dark => ElementTheme.Dark,
                _ => ElementTheme.Default,
            };
        }
        window.AppWindow.TitleBar.PreferredTheme = ColorMode switch
        {
            CfColorMode.Light => TitleBarTheme.Light,
            CfColorMode.Dark => TitleBarTheme.Dark,
            _ => TitleBarTheme.UseDefaultAppMode,
        };
    }
}
