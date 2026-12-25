using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class ButtonTests
{
    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Sizes(CfStyle style) => Ui.Run(async app =>
    {
        foreach (var density in Enum.GetValues<CfDensity>())
        {
            app.Theme.Density = density;
            foreach (var size in (CfSize[])[CfSize.Sm, CfSize.Md, CfSize.Lg])
            {
                foreach (var variant in Enum.GetValues<CfVariant>().Where(variant => variant != CfVariant.Link))
                {
                    var button = await app.Show(new Button { Content = "Save", Variant = variant, Size = size });
                    Assert.AreEqual(app.Number($"CfControlHeight{size}"), button.ActualHeight, 0.6, $"{variant} {size} {density}");
                    app.Root.Children.Clear();
                }
            }
        }
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task The_color_fills_the_whole_button(CfStyle style) => Ui.Run(async app =>
    {
        foreach (var variant in (CfVariant[])[CfVariant.Primary, CfVariant.Danger])
        {
            foreach (var button in (Control[])[new Button { Content = "Save", Variant = variant }, new HyperlinkButton { Content = "Save", Variant = variant }])
            {
                await app.Show(button);
                // The border is transparent, so a background in it would make the button smaller.
                Assert.IsTrue(button.BorderThickness == default || button.BackgroundSizing == BackgroundSizing.OuterBorderEdge, $"{button.GetType().Name} {variant}");
            }
        }
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Disabled_icon_is_visible(CfStyle style) => Ui.Run(async app =>
    {
        foreach (var variant in (CfVariant[])[CfVariant.Primary, CfVariant.Secondary])
        {
            var icon = new FontIcon { Glyph = "\uE74A" };
            var button = await app.Show(new Button { Content = icon, Variant = variant, IsIconOnly = true, IsEnabled = false });
            Assert.IsNotNull(button.Part<ContentPresenter>("ContentPresenter").Foreground, $"{variant}");
        }
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Variants(CfStyle style) => Ui.Run(async app =>
    {
        await Check(CfVariant.Primary, "Accent", "AccentContrast");
        await Check(CfVariant.Secondary, "SurfaceRaised", style == CfStyle.Cofob ? "TextStrong" : "Text");
        await Check(CfVariant.Danger, "DangerSolid", "DangerContrast");
        await Check(CfVariant.Ghost, null, "Accent");
        await Check(CfVariant.Link, null, "Accent");

        async Task Check(CfVariant variant, string? background, string foreground)
        {
            var button = await app.Show(new Button { Content = "Save", Variant = variant });
            if (background is null) Assert.AreEqual(0, button.Background.Color().A, $"{variant}");
            else Assert.AreEqual(app.Token(background), button.Background.Color(), $"{variant}");
            Assert.AreEqual(app.Token(foreground), button.Foreground.Color(), $"{variant}");
        }
    }, style);

    [TestMethod]
    public Task Only_the_link_is_underlined() => Ui.Run(async app =>
    {
        var button = await app.Show(new Button { Content = "Show details", Variant = CfVariant.Link });
        Assert.AreEqual(Windows.UI.Text.TextDecorations.Underline, Label().TextDecorations);
        button.Variant = CfVariant.Secondary;
        await Ui.Settle();
        Assert.AreEqual(Windows.UI.Text.TextDecorations.None, Label().TextDecorations);

        TextBlock Label() => button.Descendants().OfType<TextBlock>().First(text => text.Text == "Show details");
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Loading_keeps_the_focus(CfStyle style) => Ui.Run(async app =>
    {
        var button = await app.Show(new Button { Content = "Save", StartIcon = "★", EndIcon = "12" });
        await app.Show(new Button { Content = "Next" });
        Assert.IsTrue(button.Focus(FocusState.Programmatic));
        button.IsLoading = true;
        await Ui.Settle();
        Assert.IsFalse(button.IsEnabled);
        Assert.AreSame(button, FocusManager.GetFocusedElement(button.XamlRoot));
        Assert.AreEqual(Visibility.Visible, button.Part<CfRing>("Spinner").Visibility);
        Assert.AreEqual(Visibility.Collapsed, button.Part<ContentPresenter>("StartText").Visibility);
        Assert.AreEqual(Visibility.Collapsed, button.Part<ContentPresenter>("EndText").Visibility);

        button.IsLoading = false;
        await Ui.Settle();
        Assert.IsTrue(button.IsEnabled);
        Assert.IsFalse(button.AllowFocusWhenDisabled);
        Assert.AreSame(button, FocusManager.GetFocusedElement(button.XamlRoot));
        Assert.AreEqual(Visibility.Collapsed, button.Part<CfRing>("Spinner").Visibility);
        Assert.AreEqual(Visibility.Visible, button.Part<ContentPresenter>("StartText").Visibility);
    }, style);

    [TestMethod]
    public Task Loading_does_not_enable_a_disabled_button() => Ui.Run(async app =>
    {
        var button = await app.Show(new Button { Content = "Save", IsEnabled = false });
        button.IsLoading = true;
        button.IsLoading = false;
        Assert.IsFalse(button.IsEnabled);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Disabled_text_has_the_disabled_color(CfStyle style) => Ui.Run(async app =>
    {
        // In the system style the first two variants have the template of WinUI.
        foreach (var variant in Enum.GetValues<CfVariant>().Where(
            variant => style == CfStyle.Cofob || variant is not (CfVariant.Primary or CfVariant.Secondary)))
        {
            var button = await app.Show(new Button { Content = "Save", Variant = variant, IsEnabled = false });
            var label = button.Descendants().OfType<TextBlock>().First(text => text.Text == "Save");
            Assert.AreEqual(app.Brush($"CfButton{variant}DisabledBrush"), label.Foreground.Color(), $"{variant}");
        }
    }, style);
}
