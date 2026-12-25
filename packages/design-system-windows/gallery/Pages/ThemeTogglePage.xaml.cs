using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ThemeTogglePage : GalleryPage
{
    public ThemeTogglePage() => InitializeComponent();

    void OnLoaded(object sender, RoutedEventArgs e)
    {
        TwoModes.Cycle = (CfColorMode[])[CfColorMode.Light, CfColorMode.Dark];
        CfTheme.Current.ColorModeChanged += OnColorModeChanged;
        Unloaded += (_, _) => CfTheme.Current.ColorModeChanged -= OnColorModeChanged;
        OnThemeChanged(IconToggle, null);
    }

    void OnColorModeChanged(object? sender, CfColorMode mode) => Last.Text = $"Last choice: {mode}";

    CfColorMode Next => IconToggle.ActualTheme == ElementTheme.Dark ? CfColorMode.Light : CfColorMode.Dark;

    void OnThemeChanged(FrameworkElement sender, object? args)
    {
        ToggleIcon.Glyph = Next == CfColorMode.Light ? "\uE706" : "\uE708";
        AutomationProperties.SetName(IconToggle, $"Switch to {Next} theme");
    }

    void Switch(object sender, RoutedEventArgs e) => CfTheme.Current.ColorMode = Next;
}
