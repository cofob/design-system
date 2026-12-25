using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class TypographyTests
{
    [TestMethod]
    public Task Heading_has_the_size_and_the_level() => Ui.Run(async app =>
    {
        var level = await app.Show(new TextBlock { Text = "Title", Heading = 3 });
        Assert.IsTrue(level.FontSize > app.Number("CfHeading3xl") && level.FontSize <= app.Number("CfFont3xlWide"), $"{level.FontSize}");
        Assert.AreEqual(AutomationHeadingLevel.Level3, AutomationProperties.GetHeadingLevel(level));

        level.HeadingSize = CfHeadingSize.Sm;
        Assert.AreEqual(app.Number("CfHeadingLg"), level.FontSize);
        Assert.AreEqual(AutomationHeadingLevel.Level3, AutomationProperties.GetHeadingLevel(level));
    });

    [TestMethod]
    public Task Large_heading_grows_with_the_window() => Ui.Run(async app =>
    {
        var (large, small, own) = (new TextBlock { Text = "Title", Heading = 2 }, new TextBlock { Heading = 6 }, new TextBlock { Heading = 2, FontSize = 50 });
        await app.Show(new StackPanel { Children = { large, small, own } });
        var changes = 0;
        large.SizeChanged += (_, _) => changes++;
        foreach (var width in (int[])[320, 760, 1200, 1500, 760])
        {
            var scale = large.XamlRoot.RasterizationScale;
            app.Window.AppWindow.ResizeClient(new((int)(width * scale), 600));
            await Ui.Settle();
            var expected = 30 + 10 * Math.Clamp((large.XamlRoot.Size.Width - 320) / 880, 0, 1);
            Assert.AreEqual(expected, large.FontSize, 0.01, $"{width}");
            Assert.AreEqual(expected * 1.12, large.LineHeight, 0.02, $"{width}");
        }
        // One layout for each new size.
        Assert.IsTrue(changes <= 5, $"{changes}");
        Assert.AreEqual((16d, 50d), (small.FontSize, own.FontSize));
        app.Theme.Density = CfDensity.Comfortable;
        await Ui.Settle();
        Assert.IsTrue(large.FontSize > 40, $"{large.FontSize}");
        large.Heading = 6;
        await Ui.Settle();
        Assert.AreEqual(app.Number("CfHeadingLg"), large.FontSize);
        app.Window.AppWindow.Resize(new(1000, 900));
    });

    [TestMethod]
    public Task Text_has_sizes_and_tones() => Ui.Run(async app =>
    {
        var text = await app.Show(new TextBlock { Text = "Text", Size = CfSize.Sm, Tone = CfTone.Muted });
        Assert.AreEqual(app.Number("CfFontSm"), text.FontSize);
        Assert.AreEqual(app.Token("TextMuted"), text.Foreground.Color());

        app.Theme.ColorMode = CfColorMode.Dark;
        await Ui.Settle();
        Assert.AreEqual(app.Token("TextMuted", "Default"), text.Foreground.Color());

        text.Tone = CfTone.Default;
        Assert.AreEqual(app.Token("Text", "Default"), text.Foreground.Color());
    });

    [TestMethod]
    public Task SetBrush_and_SetResource_follow_the_theme_and_the_density() => Ui.Run(async app =>
    {
        var border = new Border();
        border.SetBrush(Border.BackgroundProperty, CfColor.Accent).SetResource(FrameworkElement.HeightProperty, "CfControlHeightMd");
        await app.Show(border);
        Assert.AreEqual(app.Token("Accent"), border.Background.Color());
        Assert.AreEqual(32, border.Height);

        app.Theme.ColorMode = CfColorMode.Dark;
        app.Theme.Density = CfDensity.Dense;
        await Ui.Settle();
        Assert.AreEqual(app.Token("Accent", "Default"), border.Background.Color());
        Assert.AreEqual(24, border.Height);

        // The density of a part of the window
        app.Root.Children.Clear();
        await app.Show(new StackPanel { Density = CfDensity.Comfortable, Children = { border } });
        Assert.AreEqual(40, border.Height);

        border.ClearResource(Border.BackgroundProperty);
        Assert.IsNull(border.Background);
    });

    [TestMethod]
    public Task Highlight_marks_each_match() => Ui.Run(async app =>
    {
        var text = await app.Show(new TextBlock { Text = "Back up the backup (a.b)", Highlight = "back" });
        CollectionAssert.AreEqual(new[] { (0, 4), (12, 4) }, Ranges(text));

        text.IsHighlightCaseSensitive = true;
        CollectionAssert.AreEqual(new[] { (12, 4) }, Ranges(text));

        // The query is a text and not a pattern.
        text.Highlight = "a.b";
        CollectionAssert.AreEqual(new[] { (20, 3) }, Ranges(text));
        text.Text = "aab";
        Assert.IsEmpty(text.TextHighlighters);

        static (int, int)[] Ranges(TextBlock text) =>
            [.. text.TextHighlighters.SelectMany(highlighter => highlighter.Ranges).Select(range => (range.StartIndex, range.Length))];
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Link_has_an_underline_and_a_button_look(CfStyle style) => Ui.Run(async app =>
    {
        var link = await app.Show(new HyperlinkButton { Content = "Blog", Underline = CfUnderline.Always });
        Assert.AreEqual(Windows.UI.Text.TextDecorations.Underline, Text(link).TextDecorations);
        Assert.AreEqual(0, Text(link).TransformToVisual(link).TransformPoint(default).X, 0.6);
        link.Underline = CfUnderline.None;
        await Ui.Settle();
        Assert.AreEqual(Windows.UI.Text.TextDecorations.None, Text(link).TextDecorations);
        link.IsQuiet = true;
        await Ui.Settle();
        Assert.AreEqual(app.Token("Text"), link.Foreground.Color());
        Assert.AreEqual(Windows.UI.Text.TextDecorations.Underline, Text(link).TextDecorations);

        var button = await app.Show(new HyperlinkButton { Content = "Prices", Variant = CfVariant.Danger });
        Assert.AreEqual(32, button.ActualHeight);
        Assert.AreEqual(app.Token("DangerSolid"), button.Background.Color());
        Assert.AreEqual(AutomationControlType.Hyperlink, FrameworkElementAutomationPeer.CreatePeerForElement(button).GetAutomationControlType());

        static TextBlock Text(HyperlinkButton link) => link.Descendants().OfType<TextBlock>().First(text => text.Text == "Blog");
    }, style);

    [TestMethod]
    public Task Code_copies_its_value() => Ui.Run(async app =>
    {
        var copied = new List<string>();
        CfClipboard.Write = copied.Add;
        var states = new List<CfCopyState>();
        var code = new CfCode { Text = "4f1c2ab", Copyable = CfCopyable.Hover, ResetAfter = TimeSpan.FromMilliseconds(200) };
        code.StateChanged += (_, state) => states.Add(state);
        await app.Show(code);
        var button = code.Part<Button>("CopyButton");
        Assert.AreEqual(0, button.Opacity);
        Assert.AreEqual("Copy", AutomationProperties.GetName(button));

        Ui.Click(button);
        Assert.AreEqual("Copied", AutomationProperties.GetName(button));
        Assert.AreEqual(1, button.Opacity);
        code.CopyValue = "4f1c2ab9d0";
        Ui.Click(button);
        CollectionAssert.AreEqual(new[] { "4f1c2ab", "4f1c2ab9d0" }, copied);
        await Task.Delay(500);
        Assert.AreEqual("Copy", AutomationProperties.GetName(button));
        CollectionAssert.AreEqual(new[] { CfCopyState.Copied, CfCopyState.Copied, CfCopyState.Idle }, states);
    });

    [TestMethod]
    public Task Code_is_on_the_line_of_the_text() => Ui.Run(async app =>
    {
        var code = new CfCode { Text = "npm ci" };
        await app.Show(new RichTextBlock
        {
            Blocks = { new Paragraph { Inlines = { new Run { Text = "Run " }, new InlineUIContainer { Child = code } } } },
        });
        await Ui.Settle();
        var text = code.Part<TextBlock>("Code");
        Assert.AreEqual(Math.Round(text.Margin.Top + text.BaselineOffset - code.ActualHeight), code.Margin.Bottom);
        Assert.IsLessThan(0, code.Margin.Bottom);
    });
}
