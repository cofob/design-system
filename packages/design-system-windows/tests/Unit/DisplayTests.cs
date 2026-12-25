using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;

namespace Cofob.DesignSystem.Tests;

/// <summary>Badges, alerts, cards, values, and the formatters.</summary>
[TestClass]
public class DisplayTests
{
    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    [TestMethod]
    public Task Badge() => Ui.Run(async app =>
    {
        var badge = await app.Show(new CfBadge { Content = "Published", Tone = CfTone.Success });
        Assert.AreEqual(app.Token("Success"), badge.Foreground.Color());
        Assert.AreEqual(app.Token("SuccessSurface"), badge.Background.Color());
        Assert.AreEqual(21, badge.ActualHeight, 0.6, "The height on the web");
        badge.Variant = CfBadgeVariant.Solid;
        Assert.AreEqual(app.Token("Success"), badge.Background.Color());
        Assert.AreEqual(app.Token("Canvas"), badge.Foreground.Color());
        badge.Variant = CfBadgeVariant.Outline;
        Assert.AreEqual(app.Token("Success"), badge.BorderBrush.Color());
        badge.Size = CfSize.Lg;
        Assert.AreEqual(13, badge.FontSize);
        app.Theme.ColorMode = CfColorMode.Dark;
        await Ui.Settle();
        Assert.AreEqual(app.Token("Success", "Default"), badge.Foreground.Color());
    });

    [TestMethod]
    public Task Tag_is_removed() => Ui.Run(async app =>
    {
        var tag = await app.Show(new CfTag { Content = "layout", IsRemovable = true, RemoveLabel = "Remove layout" });
        var removed = 0;
        tag.Removed += (_, _) => removed++;
        var button = tag.Part<Button>("Remove");
        Assert.AreEqual("Remove layout", Peer(button).GetName());
        Assert.AreEqual(24, button.ActualWidth, "The target size");
        Assert.AreEqual(19, tag.ActualHeight, 1, "The button does not make the tag higher");
        Ui.Click(button);
        Assert.AreEqual(1, removed);
        tag.IsRemovable = false;
        Assert.AreEqual(Visibility.Collapsed, button.Visibility);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Alert(CfStyle style) => Ui.Run(async app =>
    {
        var alert = await app.Show(new InfoBar { Title = "Changes saved", Message = "The new version is live.", IsOpen = true, Severity = InfoBarSeverity.Success });
        var text = alert.Descendants().OfType<TextBlock>().First(block => block.Text == "The new version is live.");
        if (style == CfStyle.Cofob) Assert.AreEqual(app.Token("Success"), text.Foreground.Color());
        alert.Tone = CfTone.Accent;
        await Ui.Settle();
        Assert.AreEqual(app.Token("Accent"), text.Foreground.Color());
        Assert.AreEqual(app.Token("AccentSoft"), alert.Background.Color());
        var close = alert.Descendants().OfType<Button>().Single();
        Assert.IsFalse(string.IsNullOrEmpty(Peer(close).GetName()));
        Ui.Click(close);
        Assert.IsFalse(alert.IsOpen);
        await Ui.Settle();
        Assert.AreEqual(0, alert.ActualHeight, 0.5);
    }, style);

    [TestMethod]
    public Task Values_are_read_only() => Ui.Run(async app =>
    {
        CfValueBar[] bars =
        [
            new CfProgress { Value = 150, Maximum = 500, Label = "Upload" },
            new CfMeter { Value = 150, Maximum = 500, Label = "Disk", Low = 350, High = 450, Optimum = 0 },
            new CfCircularProgress { Value = 150, Maximum = 500, Label = "Memory" },
        ];
        foreach (var bar in bars)
        {
            await app.Show(bar);
            Assert.AreEqual(150, bar.Value, "The value can come before the maximum");
            var peer = Peer(bar);
            Assert.AreEqual(bar.Label, peer.GetName());
            Assert.AreEqual("30%", peer.GetItemStatus());
            Assert.AreEqual("30%", bar.Part<TextBlock>("ValueText").Text);
            var range = (IRangeValueProvider)peer.GetPattern(PatternInterface.RangeValue);
            Assert.IsTrue(range.IsReadOnly);
            // UI Automation wants 0 to 100 for a progress bar.
            Assert.AreEqual((0d, 100d), (range.Minimum, range.Maximum));
            Assert.AreEqual(30, range.Value, 0.001);
            bar.ValueText = "150 of 500 GB";
            Assert.AreEqual("150 of 500 GB", peer.GetItemStatus());
            Assert.AreEqual("150 of 500 GB", ((IValueProvider)peer.GetPattern(PatternInterface.Value)).Value);
        }
        var progress = (CfProgress)bars[0];
        progress.IsIndeterminate = true;
        Assert.IsNull(Peer(progress).GetPattern(PatternInterface.RangeValue), "There is no value");
    });

    [TestMethod]
    public Task Meter_colors() => Ui.Run(async app =>
    {
        var meter = await app.Show(new CfMeter { Maximum = 500, Low = 350, High = 450, Optimum = 0, Value = 120, Width = 400 });
        var fill = meter.Part<Border>("Fill");
        Assert.AreEqual(app.Token("Success"), fill.Background.Color());
        Assert.AreEqual(96, fill.ActualWidth, 0.5);
        Assert.AreEqual(279, meter.Part<FrameworkElement>("LowMark").Margin.Left, 0.5);
        meter.Value = 390;
        Assert.AreEqual(app.Token("Warning"), fill.Background.Color());
        meter.Value = 470;
        Assert.AreEqual(app.Token("Danger"), fill.Background.Color());
        (meter.Low, meter.High) = (double.NaN, double.NaN);
        Assert.AreEqual(app.Token("Accent"), fill.Background.Color());
        // Without an optimum the middle is good, as in HTML.
        (meter.Low, meter.High, meter.Optimum, meter.Value) = (100, 400, double.NaN, 450);
        Assert.AreEqual(1, meter.Level);
    });

    [TestMethod]
    public Task Timeline() => Ui.Run(async app =>
    {
        var line = await app.Show(new CfTimeline { Items = { new CfTimelineItem { Title = "Packed" }, new CfTimelineItem { Title = "Sent", Tone = CfTone.Success } } });
        var items = line.Items.Cast<CfTimelineItem>().ToArray();
        Assert.AreEqual(Visibility.Visible, items[0].Part<Rectangle>("Line").Visibility);
        Assert.AreEqual(Visibility.Collapsed, items[1].Part<Rectangle>("Line").Visibility);
        Assert.AreEqual("Success: Sent", Peer(items[1]).GetName());
        line.Items.Add(new CfTimelineItem { Title = "Delivery" });
        await Ui.Settle();
        Assert.AreEqual(Visibility.Visible, items[1].Part<Rectangle>("Line").Visibility, "The last event is another one");
        Assert.AreEqual(3, AutomationProperties.GetSizeOfSet(items[0]));
        var link = new HyperlinkButton { Content = "Open the parcel" };
        items[1].Title = link;
        await Ui.Settle();
        Assert.IsTrue(link.ActualHeight > 0, "The title can be a link");
        Assert.AreEqual("Success: Open the parcel", Peer(items[1]).GetName());
        items[1].Title = "Sent";
        await Ui.Settle();
        Assert.IsFalse(link.IsLoaded);
    });

    [TestMethod]
    public Task Description_list() => Ui.Run(async app =>
    {
        var item = new CfDescription { Term = "Upload size", Content = "5 MB" };
        var list = await app.Show(new CfDescriptionList { Layout = CfDescriptionLayout.SideBySide, TermWidth = 128, Width = 600, Children = { item } });
        var text = item.Descendants().OfType<TextBlock>().Single(block => block.Text == "5 MB");
        double Left() => text.TransformToVisual(list).TransformPoint(default).X;
        Assert.AreEqual(140, Left(), 0.5);
        list.Width = 200;
        await Ui.Settle();
        Assert.AreEqual(0, Left(), 0.5, "A narrow list has the description under the term");
    });

    [TestMethod]
    public Task Keys() => Ui.Run(async app =>
    {
        CollectionAssert.AreEqual((string[])["Ctrl", "Shift", "P"], CfKbd.Split("mod+shift+p").Names);
        CollectionAssert.AreEqual((string[])["Ctrl", "+"], CfKbd.Split("Ctrl++").Names);
        CollectionAssert.AreEqual((string[])["+"], CfKbd.Split("+").Names);
        CollectionAssert.AreEqual((string[])["Caps Lock"], CfKbd.Split("Caps Lock").Names);
        Assert.AreEqual("then", CfKbd.Split("G N").Separator);
        var key = await app.Show(new CfKbd { Keys = "Ctrl+K" });
        Assert.AreEqual("Ctrl + K", Peer(key).GetName());
        key.Label = "Search";
        Assert.AreEqual("Search", Peer(key).GetName());
    });

    [TestMethod]
    public Task Image_follows_the_theme() => Ui.Run(async app =>
    {
        var (day, night) = (new Microsoft.UI.Xaml.Media.Imaging.WriteableBitmap(16, 9), new Microsoft.UI.Xaml.Media.Imaging.WriteableBitmap(16, 9));
        var image = await app.Show(new CfImage { Source = day, DarkSource = night, AspectRatio = 2, Width = 300 });
        Assert.AreEqual(150, image.Part<Grid>("Media").ActualHeight, 0.5);
        Assert.AreSame(day, image.Part<Image>("Picture").Source);
        app.Theme.ColorMode = CfColorMode.Dark;
        await Ui.Settle();
        Assert.AreSame(night, image.Part<Image>("Picture").Source);
    });

    [TestMethod]
    public Task Relative_time_in_a_text() => Ui.Run(async app =>
    {
        var text = await app.Show(new TextBlock { RelativeTime = DateTimeOffset.Now.AddMinutes(-5), Language = "en" });
        Assert.AreEqual("5 minutes ago", text.Text);
        text.Language = "de";
        text.RelativeTime = DateTimeOffset.Now.AddHours(2.5);
        Assert.AreEqual("in 2 Stunden", text.Text);
        // The text changes without a new value.
        text.Language = "en";
        text.RelativeTime = DateTimeOffset.Now.AddMinutes(-2).AddMilliseconds(400);
        Assert.AreEqual("1 minute ago", text.Text);
        await Task.Delay(900);
        Assert.AreEqual("2 minutes ago", text.Text);
    });

    [TestMethod]
    public void Formats()
    {
        var (english, german, french) = (CultureInfo.GetCultureInfo("en-US"), CultureInfo.GetCultureInfo("de"), CultureInfo.GetCultureInfo("fr"));
        CultureInfo.CurrentUICulture = english;
        Assert.AreEqual("1,284,300", CfFormat.Number(1284300));
        Assert.AreEqual("1.284.300,5", CfFormat.Number(1284300.5, "#,##0.###", german));
        Assert.AreEqual("", CfFormat.Number(double.NaN));
        Assert.AreEqual("1.3M", CfFormat.Compact(1284300));
        Assert.AreEqual("€12.50", CfFormat.Currency(12.5, "EUR"));
        Assert.AreEqual("1.5 MB", CfFormat.Bytes(1536000));
        Assert.AreEqual("1.5 MiB", CfFormat.Bytes(1536000, true).Replace('\u00a0', ' '));
        Assert.AreEqual("1 MB", CfFormat.Bytes(999_999));
        Assert.AreEqual("512 bytes", CfFormat.Bytes(512));
        (string Text, TimeSpan Value)[] durations =
        [
            ("0s", default), ("240ms", TimeSpan.FromMilliseconds(240)), ("1.5s", TimeSpan.FromMilliseconds(1500)), ("3m 4s", new(0, 3, 4)),
            ("1h", TimeSpan.FromMilliseconds(3_599_900)), ("2h 5m", new(2, 5, 10)), ("3d 2h", new(3, 2, 1, 0)), ("-1m", new(0, -1, 0)),
        ];
        foreach (var (text, value) in durations) Assert.AreEqual(text, CfFormat.Duration(value));
        Assert.AreEqual("1,5 Mo", CfFormat.Bytes(1536000, false, french).Replace('\u00a0', ' ').Replace('\u202f', ' '));
        var now = DateTimeOffset.UtcNow;
        Assert.AreEqual("now", CfFormat.RelativeTime(now.AddSeconds(-20), now));
        Assert.AreEqual("1 day ago", CfFormat.RelativeTime(now.AddDays(-1.5), now));
        Assert.AreEqual("in 3 weeks", CfFormat.RelativeTime(now.AddDays(22), now));
        Assert.AreEqual("vor 6 Jahren", CfFormat.RelativeTime(now.AddDays(-2400), now, german));
        Assert.AreEqual(TimeSpan.FromSeconds(40), CfFormat.RelativeTimeDelay(now.AddSeconds(-20), now));
    }

    [TestMethod]
    public Task Description_is_on_the_line_of_its_term() => Ui.Run(async app =>
    {
        var item = new CfDescription { Term = "Search", Content = new CfKbd { Keys = "Ctrl+K" } };
        await app.Show(new CfDescriptionList { Layout = CfDescriptionLayout.SideBySide, Width = 600, Children = { item } });
        double Line(TextBlock text) => text.TransformToVisual(item).TransformPoint(new(0, 0)).Y + text.BaselineOffset;
        var key = item.Descendants().OfType<CfKbd>().Single().Descendants().OfType<TextBlock>().First();
        Assert.AreEqual(Line(item.Part<TextBlock>("TermBlock")), Line(key), 1);
    });
}
