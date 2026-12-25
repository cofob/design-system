using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.System;
using DayOfWeek = Windows.Globalization.DayOfWeek;

namespace Cofob.DesignSystem.Tests;

/// <summary>CfBoard, CfCalendar, CfMediaGrid, CfLightbox, CfLinkPreview, and CfAttachmentList.</summary>
[TestClass]
public class CollectionTests
{
    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    static CfBoardColumn[] Tasks() =>
    [
        new("open", "Open", new CfBoardItem[] { new("a", "A"), new("b", "B"), new("c", "C") }),
        new("done", "Done", Array.Empty<CfBoardItem>()),
    ];

    static string Ids(IReadOnlyList<CfBoardColumn> columns) => string.Join("|", columns.Select(column => string.Concat(column.Items.Select(item => item.Id))));

    [TestMethod]
    [DataRow("a", "open", "c", "bac|")]
    [DataRow("a", "open", null, "bca|")]
    [DataRow("b", "done", null, "ac|b")]
    [DataRow("x", "done", null, "abc|")]
    [DataRow("a", "other", null, "abc|")]
    public void Board_moves_a_card(string id, string column, string? before, string expected) =>
        Assert.AreEqual(expected, Ids(CfBoard.MoveItem(Tasks(), new(id, column, before))));

    [TestMethod]
    [DataRow(FlowDirection.LeftToRight, VirtualKey.Right)]
    [DataRow(FlowDirection.RightToLeft, VirtualKey.Left)]
    public Task Board_moves_a_card_with_the_keyboard(FlowDirection direction, VirtualKey forward) => Ui.Run(async app =>
    {
        var board = await app.Show(new CfBoard { Width = 700, FlowDirection = direction, CanMoveItems = true, Columns = Tasks() });
        board.ItemMoved += (_, move) => board.Columns = CfBoard.MoveItem(board.Columns!, move);
        Assert.IsNull(board.FindMove("a", VirtualKey.Up));
        board.Move(board.FindMove("a", VirtualKey.Down)!, null);
        Assert.AreEqual("bac|", Ids(board.Columns!));
        board.Move(board.FindMove("a", forward)!, null);
        Assert.AreEqual("bc|a", Ids(board.Columns!));
        Assert.IsNull(board.FindMove("a", forward));
        await Ui.Settle();
        Assert.IsTrue(board.Descendants().OfType<Button>().Any(button => AutomationProperties.GetName(button) == "Move A"));
    });

    [TestMethod]
    public Task Board_finds_the_place_under_the_pointer() => Ui.Run(async app =>
    {
        var board = await app.Show(new CfBoard { Width = 700, CanMoveItems = true, Columns = Tasks() });
        Assert.AreEqual(new CfBoardMove("a", "done", null), board.FindDrop("a", 1, new(20, 60)).Move);
        Assert.AreEqual(new CfBoardMove("a", "open", null), board.FindDrop("a", 0, new(20, 2000)).Move);
        // The place of the card itself is no move.
        Assert.IsNull(board.FindDrop("c", 0, new(20, 2000)).Move);
    });

    static CfCalendar Calendar() => new()
    {
        Width = 320,
        Culture = CultureInfo.GetCultureInfo("en-US"),
        FirstDayOfWeek = DayOfWeek.Monday,
        Value = new DateOnly(2026, 7, 14),
    };

    static CfCalendarDay Day(CfCalendar calendar, int number) =>
        calendar.Descendants().OfType<CfCalendarDay>().First(day => day.Visibility == Visibility.Visible && day.Date.Day == number);

    [TestMethod]
    public Task Calendar_selects_a_day() => Ui.Run(async app =>
    {
        var calendar = await app.Show(Calendar());
        var changes = 0;
        calendar.ValueChanged += (_, _) => changes++;
        Assert.AreEqual("July 2026", calendar.Part<TextBlock>("TitleText").Text);
        Assert.AreEqual(31, calendar.Descendants().OfType<CfCalendarDay>().Count(day => day.Visibility == Visibility.Visible));
        // 1 July 2026 is a Wednesday.
        Assert.AreEqual(2, Grid.GetColumn(Day(calendar, 1)));
        Assert.AreEqual("Tuesday, July 14, 2026", Peer(Day(calendar, 14)).GetName());
        Assert.IsTrue(Day(calendar, 14).IsChecked);
        ((IToggleProvider)Peer(Day(calendar, 20)).GetPattern(PatternInterface.Toggle)).Toggle();
        Assert.AreEqual(new DateOnly(2026, 7, 20), calendar.Value);
        Assert.AreEqual(1, changes);
        Assert.IsTrue(Day(calendar, 20).IsChecked);
        Assert.IsFalse(Day(calendar, 14).IsChecked);
        Assert.AreEqual(1, calendar.Descendants().OfType<CfCalendarDay>().Count(day => day.Visibility == Visibility.Visible && day.IsTabStop));
        calendar.Value = null;
        Assert.AreEqual(1, changes);
    });

    [TestMethod]
    [DataRow(VirtualKey.Right, false, "2026-07-15")]
    [DataRow(VirtualKey.Up, false, "2026-07-07")]
    [DataRow(VirtualKey.Home, false, "2026-07-13")]
    [DataRow(VirtualKey.End, false, "2026-07-19")]
    [DataRow(VirtualKey.PageDown, false, "2026-08-14")]
    [DataRow(VirtualKey.PageUp, true, "2025-07-14")]
    [DataRow(VirtualKey.A, false, null)]
    public Task Calendar_moves_with_the_keyboard(VirtualKey key, bool isShift, string? expected) => Ui.Run(app =>
    {
        Assert.AreEqual(expected, Calendar().Next(new(2026, 7, 14), key, isShift)?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
        return Task.CompletedTask;
    });

    [TestMethod]
    public Task Calendar_keeps_the_limits() => Ui.Run(async app =>
    {
        var calendar = Calendar();
        (calendar.MinDate, calendar.MaxDate) = (new DateOnly(2026, 7, 6), new DateOnly(2026, 8, 14));
        calendar.IsDateEnabled = date => date.Day != 15;
        await app.Show(calendar);
        Assert.IsFalse(calendar.Part<Button>("Previous").IsEnabled);
        Assert.IsTrue(calendar.Part<Button>("Next").IsEnabled);
        Assert.AreEqual(new DateOnly(2026, 7, 6), calendar.Next(new(2026, 7, 7), VirtualKey.PageUp, false));
        Assert.IsFalse(Peer(Day(calendar, 5)).IsEnabled());
        Assert.IsFalse(Peer(Day(calendar, 15)).IsEnabled());
        Ui.Click(calendar.Part<Button>("Next"));
        Assert.AreEqual("August 2026", calendar.Part<TextBlock>("TitleText").Text);
        Assert.IsFalse(calendar.Part<Button>("Next").IsEnabled);
    });

    [TestMethod]
    public Task Calendar_shows_content_of_days() => Ui.Run(async app =>
    {
        var calendar = Calendar();
        calendar.Width = 700;
        calendar.DayContent = date => date.Day == 9 ? "5 h" : null;
        await app.Show(calendar);
        Assert.AreEqual("Thursday, July 9, 2026, 5 h", Peer(Day(calendar, 9)).GetName());
        Assert.IsTrue(Day(calendar, 9).ActualHeight >= 72 * app.Number("CfDensityScale") - 1);
        Assert.IsTrue(calendar.Part<Grid>("Days").ActualWidth > 690);
        calendar.DayContent = null;
        await Ui.Settle();
        Assert.IsTrue(calendar.Part<Grid>("Days").ActualWidth <= 320);
    });

    static CfMediaGridItem Square(string name) => new() { Content = new Border(), Caption = name };

    [TestMethod]
    [DataRow(CfMediaGridVariant.Fit, 400, 1)]
    [DataRow(CfMediaGridVariant.Fit, 600, 2)]
    [DataRow(CfMediaGridVariant.Tiles, 400, 3)]
    public Task Media_grid_has_columns_for_its_width(CfMediaGridVariant variant, int width, int columns) => Ui.Run(async app =>
    {
        var grid = await app.Show(new CfMediaGrid { Width = width, Variant = variant, Children = { Square("A"), Square("B"), Square("C"), Square("D") } });
        Assert.AreEqual(columns, grid.Children.Select(child => Math.Round(child.ActualOffset.X)).Distinct().Count());
        if (variant == CfMediaGridVariant.Tiles)
        {
            var item = (CfMediaGridItem)grid.Children[0];
            Assert.AreEqual(item.ActualWidth, item.ActualHeight, 1);
        }
    });

    [TestMethod]
    public Task Picture_is_a_button_only_with_a_click() => Ui.Run(async app =>
    {
        var item = await app.Show(new CfMediaGridItem { Width = 200, Source = new Microsoft.UI.Xaml.Media.Imaging.WriteableBitmap(4, 4) });
        Assert.AreEqual(AutomationControlType.Image, Peer(item).GetAutomationControlType());
        Assert.IsNull(Peer(item).GetPattern(PatternInterface.Invoke));
        Assert.IsFalse(item.IsTabStop);
        item.IsClickEnabled = true;
        Assert.AreEqual(AutomationControlType.Button, Peer(item).GetAutomationControlType());
        Assert.IsTrue(item.IsTabStop);
    });

    static T Part<T>(Ui.App app, string name) where T : FrameworkElement =>
        VisualTreeHelper.GetOpenPopupsForXamlRoot(app.Root.XamlRoot).SelectMany(popup => popup.Child.Descendants()).OfType<T>().First(part => part.Name == name);

    [TestMethod]
    public Task Lightbox_shows_each_picture() => Ui.Run(async app =>
    {
        var opener = await app.Show(new Button { Content = "Open" });
        CfLightboxImage Photo(string label, string caption = "") => new(new Microsoft.UI.Xaml.Media.Imaging.WriteableBitmap(40, 20), label, caption);
        var lightbox = new CfLightbox { Images = new[] { Photo("Lake", "The lake"), Photo("Forest"), Photo("Ridge") }, Index = 1 };
        var changes = 0;
        lightbox.IndexChanged += (_, _) => changes++;
        TaskCompletionSource opened = new();
        lightbox.Opened += (_, _) => opened.TrySetResult();
        var shown = lightbox.ShowAsync((FrameworkElement)opener);
        await opened.Task.WaitAsync(TimeSpan.FromSeconds(5));
        await Ui.Settle();
        Assert.AreEqual(0, changes);
        Assert.AreEqual("2 / 3", Part<TextBlock>(app, "CounterText").Text);
        Assert.AreEqual(app.Root.XamlRoot.Size.Width, Part<Border>(app, "BackgroundElement").ActualWidth, 1);
        Assert.AreEqual("Image viewer", AutomationProperties.GetName(lightbox));
        Ui.Click(Part<Button>(app, "Next"));
        Ui.Click(Part<Button>(app, "Next"));
        await Ui.Settle();
        Assert.AreEqual(0, lightbox.Index);
        Assert.AreEqual(2, changes);
        Assert.AreEqual("The lake", Part<TextBlock>(app, "CaptionText").Text);
        Assert.AreEqual(0, Part<FlipView>(app, "Pages").SelectedIndex);
        Ui.Click(Part<Button>(app, "DismissButton"));
        await shown.WaitAsync(TimeSpan.FromSeconds(3));
    });

    [TestMethod]
    public Task Link_preview_reads_all_its_texts() => Ui.Run(async app =>
    {
        var preview = await app.Show(new CfLinkPreview { Width = 600, Title = "Ten short walks", Description = "Routes", Site = "walks.example" });
        Assert.AreEqual("Ten short walks, Routes, walks.example", Peer(preview).GetName());
        Assert.AreEqual(AutomationControlType.Hyperlink, Peer(preview).GetAutomationControlType());
        Assert.AreEqual(448, preview.ActualWidth, 1);
        Assert.AreEqual(Visibility.Collapsed, preview.Part<Grid>("Media").Visibility);
    });

    [TestMethod]
    [DataRow("Route.pdf", "PDF")]
    [DataRow("archive.tar.gz", "GZ")]
    [DataRow("README", "")]
    [DataRow("notes.markdown", "")]
    public void Attachment_shows_its_extension(string name, string expected) => Assert.AreEqual(expected, CfAttachmentRow.Extension(name));

    [TestMethod]
    public Task Attachments_have_buttons_for_their_events() => Ui.Run(async app =>
    {
        var list = await app.Show(new CfAttachmentList
        {
            Width = 600,
            Items = new CfAttachment[] { new("1", "Plan.zip", Progress: 40), new("2", "Minutes.docx", Error: "There is no connection."), new("3", "Route.pdf", 48_200) },
        });
        CfAttachmentRow Row(int index) => list.Descendants().OfType<CfAttachmentRow>().ElementAt(index);
        Assert.AreEqual(Visibility.Collapsed, Row(1).Part<Button>("Remove").Visibility);
        Assert.AreEqual(Visibility.Collapsed, Row(1).Part<Button>("Retry").Visibility);
        Assert.AreEqual(Visibility.Visible, Row(0).Part<ProgressBar>("Progress").Visibility);
        Assert.AreEqual("48.2 kB", Row(2).Part<TextBlock>("DetailsText").Text.Replace(',', '.'));
        list.RemoveRequested += (_, item) => list.Items = list.Items!.Where(other => other != item).ToArray();
        list.RetryRequested += (_, item) => list.Items = list.Items!.Select(other => other == item ? new CfAttachment(item.Id, item.Name, Progress: 0) : other).ToArray();
        Assert.AreEqual(Visibility.Collapsed, Row(0).Part<Button>("Retry").Visibility);
        Assert.AreEqual("Retry Minutes.docx", AutomationProperties.GetName(Row(1).Part<Button>("Retry")));
        var row = Row(1);
        Ui.Click(row.Part<Button>("Retry"));
        Assert.AreSame(row, Row(1));
        Assert.AreEqual(Visibility.Visible, row.Part<ProgressBar>("Progress").Visibility);
        Ui.Click(Row(0).Part<Button>("Remove"));
        Assert.AreEqual(2, list.Descendants().OfType<CfAttachmentRow>().Count());
        Assert.AreSame(row, Row(0));
    });
}
