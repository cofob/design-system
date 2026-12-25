using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class IconButtonTests
{
    static FontIcon Icon => new() { Glyph = "\uE710" };

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Icon_button_is_a_square(CfStyle style) => Ui.Run(async app =>
    {
        foreach (var (size, step) in ((CfSize, string)[])[(CfSize.Xs, "Xs"), (CfSize.Sm, "Sm"), (CfSize.Md, "Md"), (CfSize.Lg, "Lg")])
        {
            var button = await app.Show(new Button { Content = Icon, IsIconOnly = true, Size = size });
            Assert.AreEqual(app.Number($"CfControlHeight{step}"), button.ActualWidth, step);
            Assert.AreEqual(button.ActualWidth, button.ActualHeight, step);
            Assert.IsGreaterThan(8, button.Descendants().OfType<FontIcon>().Single().ActualWidth);
        }
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Toggle_button_looks_primary_while_it_is_checked(CfStyle style) => Ui.Run(async app =>
    {
        var toggle = await app.Show(new ToggleButton { Content = Icon, IsIconOnly = true, IsChecked = true });
        var presenter = toggle.Part<ContentPresenter>("ContentPresenter");
        Assert.AreEqual(app.Token("AccentContrast"), presenter.Foreground.Color());
        toggle.IsChecked = false;
        await Ui.Settle();
        Assert.AreEqual(app.Token(style == CfStyle.Cofob ? "TextStrong" : "Text"), presenter.Foreground.Color());
    }, style);

    [TestMethod]
    public Task Badge_shows_a_short_number_and_tells_the_status() => Ui.Run(async app =>
    {
        var button = await app.Show(new Button { Content = Icon, IsIconOnly = true, Badge = 120 });
        Assert.AreEqual("99+", button.Part<TextBlock>("Text").Text);
        Assert.AreEqual("99+", AutomationProperties.GetItemStatus(button));
        button.BadgeLabel = "120 unread";
        Assert.AreEqual("120 unread", AutomationProperties.GetItemStatus(button));

        button.Badge = 0;
        Assert.AreEqual(Visibility.Collapsed, button.Descendants().OfType<CfBadgeMark>().Single().Visibility);
        Assert.AreEqual("", AutomationProperties.GetItemStatus(button));
        button.Badge = true;
        Assert.AreEqual(Visibility.Visible, button.Descendants().OfType<CfBadgeMark>().Single().Visibility);
        Assert.AreEqual("", button.Part<TextBlock>("Text").Text);
    });

    [TestMethod]
    public Task Loading_replaces_the_icon() => Ui.Run(async app =>
    {
        var button = await app.Show(new Button { Content = Icon, IsIconOnly = true, IsLoading = true });
        Assert.IsTrue(button.Part<CfRing>("Spinner").IsActive);
        Assert.AreEqual(Visibility.Collapsed, button.Part<Viewbox>("OwnIcon").Visibility);
        button.IsLoading = false;
        Assert.AreEqual(Visibility.Visible, button.Part<Viewbox>("OwnIcon").Visibility);
    });

    [TestMethod]
    public Task Copy_button_shows_the_result() => Ui.Run(async app =>
    {
        CfClipboard.Write = _ => { };
        var button = await app.Show(new CfCopyButton { Value = "npm install", ResetAfter = TimeSpan.FromMilliseconds(200) });
        var foreground = button.Foreground.Color();
        Ui.Click(button);
        Assert.AreEqual("Copied", button.Content);
        Assert.AreEqual(app.Token("Success"), button.Foreground.Color());
        await Task.Delay(500);
        Assert.AreEqual("Copy", button.Content);
        Assert.AreEqual(foreground, button.Foreground.Color());

        CfClipboard.Write = _ => throw new System.Runtime.InteropServices.COMException();
        Ui.Click(button);
        Assert.AreEqual(CfCopyState.Error, button.State);
        Assert.AreEqual("Try again", AutomationProperties.GetName(button));

        button.IsIconOnly = true;
        Assert.IsInstanceOfType<FontIcon>(button.Content);
        Assert.AreEqual("Try again", AutomationProperties.GetName(button));
    });

    [TestMethod]
    public Task Theme_toggle_goes_through_the_cycle() => Ui.Run(async app =>
    {
        var toggle = await app.Show(new CfThemeToggle());
        Assert.AreEqual("Light theme. Switch to Dark theme.", AutomationProperties.GetName(toggle));
        Ui.Click(toggle);
        Assert.AreEqual(CfColorMode.Dark, app.Theme.ColorMode);
        Assert.AreEqual("Dark theme", toggle.Content);
        toggle.Cycle = (CfColorMode[])[CfColorMode.Light, CfColorMode.Dark];
        Ui.Click(toggle);
        Assert.AreEqual(CfColorMode.Light, app.Theme.ColorMode);

        // System is outside the cycle.
        app.Theme.ColorMode = CfColorMode.System;
        await Ui.Settle();
        var before = toggle.ActualTheme;
        Ui.Click(toggle);
        await Ui.Settle();
        Assert.AreNotEqual(before, toggle.ActualTheme);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Spinner_has_sizes(CfStyle style) => Ui.Run(async app =>
    {
        var ring = await app.Show(new ProgressRing());
        Assert.AreEqual(app.Number("CfIcon5"), ring.ActualWidth);
        ring.Size = CfSize.Lg;
        Assert.AreEqual(app.Number("CfIcon8"), ring.Width);
        if (style == CfStyle.Cofob) Assert.IsTrue(ring.Descendants().OfType<CfRing>().Single().IsActive);
    }, style);
}
