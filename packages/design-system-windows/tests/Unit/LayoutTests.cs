using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class LayoutTests
{
    static Border Box(double width, double height) => new() { Width = width, Height = height };

    static Rect[] Places(Panel panel) =>
        [.. panel.Children.Select(child => new Rect(
            child.TransformToVisual(panel).TransformPoint(new(0, 0)),
            new Size(((FrameworkElement)child).ActualWidth, ((FrameworkElement)child).ActualHeight)))];

    [TestMethod]
    public Task Stack_gap_follows_the_density() => Ui.Run(async app =>
    {
        var stack = await app.Show(new StackPanel { Gap = CfGap.Md });
        Assert.AreEqual(app.Number("CfSpace4"), stack.Spacing);
        app.Theme.Density = CfDensity.Dense;
        await Ui.Settle();
        Assert.AreEqual(app.Number("CfSpace4"), stack.Spacing);
        stack.Gap = null;
        Assert.AreEqual(0, stack.Spacing);
    });

    [TestMethod]
    public Task Inline_wraps_and_aligns() => Ui.Run(async app =>
    {
        var inline = new CfInline { Width = 230, Gap = CfGap.None, Children = { Box(100, 20), Box(100, 40), Box(100, 20) } };
        await app.Show(inline);
        CollectionAssert.AreEqual(new Rect[] { new(0, 10, 100, 20), new(100, 0, 100, 40), new(0, 40, 100, 20) }, Places(inline));

        inline.Justify = CfJustify.End;
        inline.Align = CfAlign.End;
        await Ui.Settle();
        CollectionAssert.AreEqual(new Rect[] { new(30, 20, 100, 20), new(130, 0, 100, 40), new(130, 40, 100, 20) }, Places(inline));

        inline.Justify = CfJustify.Between;
        inline.Align = CfAlign.Start;
        await Ui.Settle();
        CollectionAssert.AreEqual(new Rect[] { new(0, 0, 100, 20), new(130, 0, 100, 40), new(0, 40, 100, 20) }, Places(inline));

        inline.Children[0].Visibility = Visibility.Collapsed;
        await Ui.Settle();
        Assert.AreEqual(40, inline.ActualHeight);
    });

    [TestMethod]
    public Task Inline_without_wrapping_makes_the_widest_child_smaller() => Ui.Run(async app =>
    {
        var text = new TextBlock { Text = "Send a weekly summary to all members", TextWrapping = TextWrapping.Wrap };
        var inline = await app.Show(new CfInline { Width = 160, Gap = CfGap.None, IsWrapping = false, Children = { text, Box(60, 20) } });
        Assert.IsLessThanOrEqualTo(100, text.ActualWidth);
        Assert.IsGreaterThan(20, inline.ActualHeight);

        text.Text = "Name";
        CfInline.SetGrow(text, true);
        inline.InvalidateMeasure();
        await Ui.Settle();
        Assert.AreEqual(100, Places(inline)[1].X, 1);
    });

    [TestMethod]
    public Task Grid_has_as_many_columns_as_fit() => Ui.Run(async app =>
    {
        var grid = new CfGrid { Width = 400, Gap = CfGap.None, MinColumnWidth = 120 };
        for (var index = 0; index < 4; index++) grid.Children.Add(new Border { Height = 20 });
        await app.Show(grid);
        Assert.AreEqual(new Rect(0, 20, 400 / 3.0, 20).Y, Places(grid)[3].Y);
        Assert.AreEqual(400 / 3.0, Places(grid)[1].X, 1);

        grid.Columns = 2;
        await Ui.Settle();
        Assert.AreEqual(200, Places(grid)[1].X);
        Assert.AreEqual(20, Places(grid)[2].Y);

        // One child fills the row unless there is a number of columns.
        while (grid.Children.Count > 1) grid.Children.RemoveAt(1);
        await Ui.Settle();
        Assert.AreEqual(200, Places(grid)[0].Width);
        grid.Columns = 0;
        await Ui.Settle();
        Assert.AreEqual(400, Places(grid)[0].Width);
    });

    [TestMethod]
    public Task Split_puts_the_side_under_the_content_if_it_is_narrow() => Ui.Run(async app =>
    {
        var side = new Border { Height = 20 };
        CfSplit.SetIsSide(side, true);
        var split = await app.Show(new CfSplit { Width = 800, SideWidth = 200, Gap = CfGap.None, Children = { side, new Border { Height = 40 } } });
        CollectionAssert.AreEqual(new Rect[] { new(0, 0, 600, 40) }, Places(split)[1..].Select(place => place with { X = place.X - 200 }).ToArray());

        split.Width = 400;
        await Ui.Settle();
        Assert.AreEqual(20, Places(split)[1].Y);
        Assert.AreEqual(400, Places(split)[0].Width);

        split.HidesNarrowSide = true;
        await Ui.Settle();
        Assert.AreEqual(40, split.ActualHeight);
        Assert.AreEqual(0, Places(split)[1].Y);
    });

    [TestMethod]
    [DataRow(CfContainerSize.Narrow, 672)]
    [DataRow(CfContainerSize.Default, 1024)]
    [DataRow(CfContainerSize.Full, 1200)]
    public Task Container_limits_the_width(CfContainerSize size, double width) => Ui.Run(async app =>
    {
        var content = new Border { Height = 10 };
        await app.Show(new CfContainer { Width = 1200, Size = size, Content = content });
        Assert.AreEqual(width, content.ActualWidth);
    });

    [TestMethod]
    public Task Section_names_its_group() => Ui.Run(async app =>
    {
        var section = await app.Show(new CfSection
        {
            Width = 800, Title = "Shipping", Eyebrow = "Work", Layout = CfSectionLayout.SideBySide, Spacing = CfSize.Lg,
            Content = new TextBlock { Text = "Next day" },
        });
        var peer = FrameworkElementAutomationPeer.CreatePeerForElement(section);
        Assert.AreEqual("Shipping", peer.GetName());
        Assert.AreEqual(AutomationControlType.Group, peer.GetAutomationControlType());
        Assert.AreEqual("WORK", section.Part<TextBlock>("EyebrowText").Text);
        Assert.AreEqual(app.Number("CfSpace16"), section.Margin.Top);
        Assert.AreEqual(200, section.Part<StackPanel>("Header").ActualWidth);
    });

    [TestMethod]
    public Task Side_by_side_section_has_its_space_after_the_first_layout() => Ui.Run(async app =>
    {
        Border side = new() { Height = 10 }, main = new() { Height = 10 };
        CfSplit.SetIsSide(side, true);
        var split = new CfSplit { Width = 800, SideWidthFor = _ => 200, Children = { side, main } };
        await app.Show(split);
        Assert.AreEqual(200 + app.Number("CfSpace8"), LayoutInformation.GetLayoutSlot(main).X, 0.6);
    });

    [TestMethod]
    public Task Separator_has_a_direction() => Ui.Run(async app =>
    {
        var line = await app.Show(new CfSeparator { Orientation = Orientation.Vertical });
        var peer = FrameworkElementAutomationPeer.CreatePeerForElement(line);
        Assert.AreEqual(AutomationControlType.Separator, peer.GetAutomationControlType());
        Assert.AreEqual(AutomationOrientation.Vertical, peer.GetOrientation());
        Assert.AreEqual(1, line.ActualWidth);
        line.IsDecorative = true;
        Assert.IsFalse(peer.IsControlElement());
    });

    [TestMethod]
    public Task Button_group_rounds_only_the_outer_corners() => Ui.Run(async app =>
    {
        var (first, last) = (new Button { Content = "Undo" }, new Button { Content = "Redo" });
        var group = await app.Show(new CfButtonGroup { IsAttached = true, Children = { first, last } });
        Assert.AreEqual(first.ActualWidth + last.ActualWidth - 1, group.ActualWidth, 0.5);
        Assert.AreEqual(0, first.CornerRadius.TopRight);
        Assert.IsGreaterThan(0, first.CornerRadius.TopLeft);
        Assert.AreEqual(0, last.CornerRadius.BottomLeft);

        group.Orientation = Orientation.Vertical;
        await Ui.Settle();
        Assert.IsGreaterThan(0, first.CornerRadius.TopRight);
        Assert.AreEqual(first.ActualWidth, last.ActualWidth);

        group.IsAttached = false;
        await Ui.Settle();
        Assert.AreEqual(first.CornerRadius, last.CornerRadius);
    });
}
