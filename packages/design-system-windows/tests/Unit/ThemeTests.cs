using System.Reflection;
using Cofob.DesignSystem.Cofob_DesignSystem_WinUI_XamlTypeInfo;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class ThemeTests
{
    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Every_variant_and_size_has_a_style(CfStyle style) => Ui.Run(app =>
    {
        foreach (var size in (string[])["Sm", "Md", "Lg"])
        {
            string[] keys =
            [
                .. Enum.GetNames<CfVariant>().Select(variant => $"CfButton{variant}{size}Style"),
                .. Enum.GetNames<CfVariant>().Where(variant => variant != "Link").Select(variant => $"CfIconButton{variant}{size}Style"),
                $"CfTextField{size}Style",
                $"CfSpinner{size}Style",
                $"CfText{size}Style",
                $"CfSwitch{size}Style",
            ];
            foreach (var key in keys) Assert.IsInstanceOfType<Style>(app.Resources[key], key);
        }
        return Task.CompletedTask;
    }, style);

    [TestMethod]
    [DataRow(typeof(Cf))]
    [DataRow(typeof(CfTemplate))]
    public Task Templates_find_every_attached_property(Type type) => Ui.Run(_ =>
    {
        // Common.xaml registers them. A property that is not registered stops the application.
        IXamlMetadataProvider provider = (IXamlMetadataProvider)(object)new XamlMetaDataProvider();
        var known = provider.GetXamlType(type.FullName);
        Assert.IsNotNull(known);
        var names = type.GetFields(BindingFlags.Public | BindingFlags.Static)
            .Where(field => field.FieldType == typeof(DependencyProperty))
            .Select(field => field.Name[..^"Property".Length])
            .ToArray();
        Assert.IsNotEmpty(names);
        foreach (var name in names) Assert.IsNotNull(known.GetMember(name), name);
        return Task.CompletedTask;
    });

    /// <summary>The garbage collector removes the .NET object of an element that only the window uses.</summary>
    [TestMethod]
    [DataRow(CfColorMode.Light, CfColorMode.Dark)]
    [DataRow(CfColorMode.Dark, CfColorMode.Light)]
    public Task Colors_from_code_follow_the_mode_after_a_garbage_collection(CfColorMode first, CfColorMode second) => Ui.Run(async app =>
    {
        app.Theme.ColorMode = first;
        var panel = new StackPanel();
        for (var index = 0; index < 20; index++) panel.Children.Add(new Border { Height = 4 }.SetBrush(Border.BackgroundProperty, CfColor.Accent));
        await app.Show(panel);
        for (var pass = 0; pass < 2; pass++)
        {
            GC.Collect();
            await Task.Delay(50);
        }
        app.Theme.ColorMode = second;
        await Ui.Settle();
        var expected = app.Token("Accent", second == CfColorMode.Dark ? "Default" : "Light");
        foreach (var part in panel.Children.OfType<Border>()) Assert.AreEqual(expected, part.Background.Color());
        ((Border)panel.Children[0]).ClearResource(Border.BackgroundProperty);
        Assert.IsNull(((Border)panel.Children[0]).Background);
    });

    [TestMethod]
    public Task Every_theme_has_the_same_keys() => Ui.Run(app =>
    {
        var themes = app.Theme.MergedDictionaries[0].ThemeDictionaries;
        var light = Keys("Light");
        CollectionAssert.AreEquivalent(light, Keys("Default"));
        CollectionAssert.AreEquivalent(light, Keys("HighContrast"));
        foreach (var key in light) Assert.IsNotNull(((ResourceDictionary)themes["HighContrast"])[key], (string)key);
        // A contrast theme keeps the colors of WinUI.
        Assert.IsEmpty((ResourceDictionary)app.Theme.MergedDictionaries[1].ThemeDictionaries["HighContrast"]);
        return Task.CompletedTask;

        object[] Keys(string theme) => [.. ((ResourceDictionary)themes[theme]).Keys];
    });

    [TestMethod]
    public Task Contrast_theme_uses_the_system_colors() => Ui.Run(app =>
    {
        var contrast = (ResourceDictionary)app.Theme.MergedDictionaries[0].ThemeDictionaries["HighContrast"];
        Same("CfButtonPrimaryBackgroundBrush", "SystemColorHighlightColor");
        Same("CfButtonPrimaryForegroundBrush", "SystemColorHighlightTextColor");
        Same("CfButtonSecondaryDisabledBrush", "SystemColorGrayTextColor");
        Same("CfTextBrush", "SystemColorWindowTextColor");
        Same("CfCanvasBrush", "SystemColorWindowColor");
        return Task.CompletedTask;

        void Same(string brush, string color) =>
            Assert.AreEqual((Windows.UI.Color)app.Resources[color], ((Brush)contrast[brush]).Color(), brush);
    });

    [TestMethod]
    [DataRow(CfColorMode.Light, "Light")]
    [DataRow(CfColorMode.Dark, "Default")]
    public Task Controls_of_WinUI_get_the_colors(CfColorMode mode, string theme) => Ui.Run(async app =>
    {
        app.Theme.ColorMode = mode;
        var combo = await app.Show(new ComboBox());
        var check = await app.Show(new CheckBox { IsChecked = true, Content = "Check" });
        var toggle = await app.Show(new ToggleButton { IsChecked = true, Content = "Toggle" });
        Assert.AreEqual(app.Token("SurfaceRaised", theme), combo.Background.Color());
        Assert.AreEqual(app.Token("Accent", theme), check.Part<Border>("CheckedBox").Background.Color());
        Assert.AreEqual(app.Token("Accent", theme), toggle.Part<ContentPresenter>("ContentPresenter").Background.Color());
        Assert.AreEqual((FontFamily)app.Resources["CfFontFamily"] is { } font ? font.Source : "", combo.FontFamily.Source);
    });

    [TestMethod]
    public Task Color_mode_changes_controls_that_are_loaded() => Ui.Run(async app =>
    {
        var button = await app.Show(new Button { Content = "Save" });
        Assert.AreEqual(app.Token("Accent"), button.Background.Color());
        app.Theme.ColorMode = CfColorMode.Dark;
        await Ui.Settle();
        Assert.AreEqual(app.Token("Accent", "Default"), button.Background.Color());
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Density_changes_controls_that_are_loaded(CfStyle style) => Ui.Run(async app =>
    {
        var button = await app.Show(new Button { Content = "Save" });
        var field = await app.Show(new TextBox());
        foreach (var (density, height) in new[] { (CfDensity.Comfortable, 40), (CfDensity.Dense, 24), (CfDensity.Compact, 32) })
        {
            app.Theme.Density = density;
            await Ui.Settle();
            Assert.AreEqual(height, button.ActualHeight, 0.6, $"Button, {density}");
            Assert.AreEqual(height, field.ActualHeight, 0.6, $"TextBox, {density}");
        }
        Assert.AreEqual(ElementTheme.Light, button.ActualTheme);
    }, style);

    [TestMethod]
    public Task Density_of_one_part_of_a_window() => Ui.Run(async app =>
    {
        var inner = new Button { Content = "Save" };
        var panel = new StackPanel { Children = { inner } };
        var outer = await app.Show(new Button { Content = "Save" });
        await app.Show(panel);
        panel.Density = CfDensity.Dense;
        await Ui.Settle();
        Assert.AreEqual(24, inner.ActualHeight, 0.6);
        Assert.AreEqual(32, outer.ActualHeight, 0.6);
        panel.Density = null;
        await Ui.Settle();
        Assert.AreEqual(32, inner.ActualHeight, 0.6);
    });

    [TestMethod]
    public Task Flyout_has_the_theme_and_the_density() => Ui.Run(async app =>
    {
        app.Theme.ColorMode = CfColorMode.Dark;
        app.Theme.Density = CfDensity.Dense;
        var inner = new Button { Content = "Save" };
        var flyout = new Flyout { Content = new StackPanel { Children = { inner } } };
        var anchor = await app.Show(new Button { Content = "Open", Flyout = flyout });
        await Open(flyout, anchor);
        Assert.AreEqual(24, inner.ActualHeight, 0.6);
        Assert.AreEqual(app.Token("Accent", "Default"), inner.Background.Color());
        await Close(flyout);

        Cf.SetDensity(flyout, CfDensity.Comfortable);
        await Open(flyout, anchor);
        Assert.AreEqual(40, inner.ActualHeight, 0.6);
        Assert.AreEqual(24, anchor.ActualHeight, 0.6);
        await Close(flyout);
    });

    [TestMethod]
    public Task Dialog_has_the_density_and_needs_the_theme_of_the_window() => Ui.Run(async app =>
    {
        app.Theme.ColorMode = CfColorMode.Dark;
        app.Theme.Density = CfDensity.Dense;
        var inner = new Button { Content = "Save" };
        var dialog = new ContentDialog
        {
            Content = inner,
            CloseButtonText = "Close",
            XamlRoot = app.Root.XamlRoot,
            RequestedTheme = app.Root.ActualTheme,
        };
        var result = dialog.ShowAsync();
        await Task.Delay(500);
        Assert.AreEqual(24, inner.ActualHeight, 0.6);
        Assert.AreEqual(app.Token("Accent", "Default"), inner.Background.Color());
        dialog.Hide();
        await result;
    });

    /// <summary>A menu has the acrylic of Windows. Its color without transparency is the weakest case.</summary>
    [TestMethod]
    [DataRow("Light")]
    [DataRow("Default")]
    public Task Selected_item_is_visible_in_a_menu(string theme) => Ui.Run(app =>
    {
        var popup = theme == "Light" ? 0xF9 : 0x2C;
        var colors = (ResourceDictionary)app.Theme.MergedDictionaries[1].ThemeDictionaries[theme];
        // The items of ComboBox, MenuFlyout, ListView, and TreeView have one of these brushes in each state with the pointer or the selection.
        foreach (var key in (string[])["SubtleFillColorSecondaryBrush", "SubtleFillColorTertiaryBrush"])
        {
            var fill = ((Brush)colors[key]).Color();
            var shown = popup + (fill.R - popup) * fill.A / 255.0;
            Assert.IsGreaterThan(9, Math.Abs(shown - popup), key);
        }
        return Task.CompletedTask;
    });

    [TestMethod]
    public Task Manrope_has_real_weights() => Ui.Run(async app =>
    {
        double Width(string family, ushort weight)
        {
            var text = new TextBlock
            {
                Text = "Save changes to the project",
                FontSize = 40,
                FontWeight = new(weight),
                FontFamily = new(family),
            };
            text.Measure(new(double.PositiveInfinity, double.PositiveInfinity));
            return text.DesiredSize.Width;
        }
        await app.Show(new TextBlock());
        var manrope = ((FontFamily)app.Resources["CfFontFamily"]).Source;
        // Synthetic bold is the same for all weights from 600, and there is none for 500.
        double[] widths = [Width(manrope, 400), Width(manrope, 500), Width(manrope, 600), Width(manrope, 700)];
        Assert.HasCount(4, widths.Distinct().ToArray(), string.Join(", ", widths));
        Assert.AreNotEqual(Width("Segoe UI", 400), widths[0]);
    });

    static async Task Open(FlyoutBase flyout, FrameworkElement anchor)
    {
        flyout.ShowAt(anchor);
        await Task.Delay(400);
    }

    static async Task Close(FlyoutBase flyout)
    {
        flyout.Hide();
        await Task.Delay(400);
    }

    /// <summary>A style stops the application if a density does not have its resource.</summary>
    [TestMethod]
    public Task Each_density_has_the_same_resources() => Ui.Run(app =>
    {
        string[] Keys(CfDensity density) => [.. CfTheme.Load($"Density.{density}").Keys.Select(key => $"{key}").Order()];
        var expected = Keys(CfDensity.Compact);
        foreach (var density in (CfDensity[])[CfDensity.Comfortable, CfDensity.Dense]) CollectionAssert.AreEqual(expected, Keys(density), $"{density}");
        return Task.CompletedTask;
    });
}
