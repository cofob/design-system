using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ThemeProviderPage : GalleryPage
{
    public ThemeProviderPage() => InitializeComponent();

    /// <summary>The application stores the choice, for example in its settings, and sets it at the next start.</summary>
    void ShowChoice(object sender, RoutedEventArgs e)
    {
        Show(CfTheme.Current, CfTheme.Current.ColorMode);
        CfTheme.Current.ColorModeChanged += Show;
        Unloaded += (_, _) => CfTheme.Current.ColorModeChanged -= Show;
    }

    void Show(object? sender, CfColorMode mode) => Choice.Text = $"The application saves: {mode}";

    void Reset(object sender, RoutedEventArgs e) => CfTheme.Current.ColorMode = CfColorMode.System;
}
