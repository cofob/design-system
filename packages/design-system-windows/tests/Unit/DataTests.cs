using System.Collections.ObjectModel;
using System.Diagnostics;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Documents;
using Windows.System;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class DataTests
{
    const int many = 10000;

    sealed record File(string Name, int Size);

    sealed class Folder(string name, params Folder[] children)
    {
        public string Name { get; } = name;
        public ObservableCollection<Folder> Children { get; } = [.. children];
        public override string ToString() => Name;
    }

    static readonly File[] files = [new("notes.md", 12), new("photo.jpg", 840), new("report.pdf", 310)];

    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    static T Pattern<T>(AutomationPeer peer, PatternInterface pattern) => (T)peer.GetPattern(pattern);

    static CfTable Table(object? items) => new()
    {
        Width = 400,
        ItemsSource = items,
        Columns =
        {
            new() { Header = "Name", Cell = item => ((File)item).Name, IsRowHeader = true, CanSort = true, SortBy = item => ((File)item).Name },
            new() { Header = "Size", Cell = item => ((File)item).Size, IsNumeric = true, CanSort = true, SortBy = item => ((File)item).Size },
        },
    };

    static string[] Names(CfTable table) => [.. table.List.Items.Cast<File>().Select(file => file.Name)];

    static CfTableRow Row(CfTable table, int index) => (CfTableRow)((ListViewItem)table.List.ContainerFromIndex(index)).ContentTemplateRoot;

    /// <summary>The time and the number of elements that a long list needs.</summary>
    static async Task Show_long<T>(Ui.App app, T control) where T : FrameworkElement
    {
        var watch = Stopwatch.StartNew();
        await app.Show(control);
        var time = watch.Elapsed;
        var rows = control.Descendants().OfType<ListViewItem>().Count();
        Assert.IsTrue(rows is > 3 and < 100, $"{rows} rows exist.");
        Assert.IsTrue(time < TimeSpan.FromSeconds(5), $"{time}");
    }

    [TestMethod]
    public Task Table_sorts_with_its_headers() => Ui.Run(async app =>
    {
        var table = await app.Show(Table(files));
        var sorts = new List<CfTableSort>();
        table.SortChanged += (_, sort) => sorts.Add(sort);
        var size = table.Header.Cells.Last();
        Ui.Click(size.Button!);
        await Ui.Settle();
        CollectionAssert.AreEqual((string[])["notes.md", "report.pdf", "photo.jpg"], Names(table));
        Assert.AreEqual("Ascending", AutomationProperties.GetItemStatus(size.Button!));
        Ui.Click(size.Button!);
        await Ui.Settle();
        CollectionAssert.AreEqual((string[])["photo.jpg", "report.pdf", "notes.md"], Names(table));
        Assert.AreEqual("840", Row(table, 0).TextOf(1));
        table.Sort = null;
        CollectionAssert.AreEqual((string[])["notes.md", "photo.jpg", "report.pdf"], Names(table));
        CollectionAssert.AreEqual((CfTableSort[])[new("Size"), new("Size", true)], sorts);
        Assert.AreEqual("", AutomationProperties.GetItemStatus(size.Button!));
    });

    [TestMethod]
    public Task Table_selects_all_rows_that_a_person_can_select() => Ui.Run(async app =>
    {
        var table = Table(files);
        table.SelectionMode = ListViewSelectionMode.Multiple;
        table.CanSelect = item => ((File)item).Size < 800;
        await app.Show(table);
        var all = table.Header.All!;
        Assert.IsFalse(all.IsChecked);
        table.ToggleAll();
        Assert.AreEqual(2, table.SelectedItems.Count);
        Assert.IsTrue(all.IsChecked);
        Assert.IsTrue(Row(table, 0).Check!.IsChecked);
        Assert.IsFalse(Row(table, 1).Check!.IsChecked);
        Assert.IsFalse(Row(table, 1).Check!.IsEnabled);
        table.SelectedItems.Add(files[1]);
        await Ui.Settle();
        Assert.AreEqual(2, table.SelectedItems.Count);
        table.SelectedItems.Remove(files[0]);
        await Ui.Settle();
        Assert.IsNull(all.IsChecked);
        // The order of the rows does not change the selection.
        table.Sort = new("Name", true);
        Assert.AreEqual(files[2], table.SelectedItems.Single());
        table.ToggleAll();
        table.ToggleAll();
        Assert.AreEqual(0, table.SelectedItems.Count);
    });

    [TestMethod]
    public Task Table_columns_have_their_widths() => Ui.Run(async app =>
    {
        var table = Table(files);
        table.CanResizeColumns = true;
        await app.Show(table);
        CollectionAssert.AreEqual((double[])[199, 199], table.Widths);
        var handle = table.Header.Children.OfType<CfTableHandle>().First();
        var resized = 0;
        table.ColumnResized += (_, _) => resized++;
        Assert.IsTrue(handle.Press(VirtualKey.Right));
        Assert.AreEqual(215, table.Widths[0]);
        Assert.IsTrue(handle.Press(VirtualKey.Left));
        Assert.AreEqual(199, table.Widths[0]);
        Assert.AreEqual(2, resized);
        handle.Begin(100);
        handle.Drag(150);
        Assert.AreEqual(249, table.Widths[0]);
        Assert.IsTrue(handle.Press(VirtualKey.Escape));
        Assert.AreEqual(199, table.Widths[0]);
        handle.Begin(100);
        handle.Drag(-500);
        handle.End();
        Assert.AreEqual((48d, 3), (table.Widths[0], resized));
        var range = Pattern<IRangeValueProvider>(Peer(handle), PatternInterface.RangeValue);
        Assert.AreEqual((48d, 48d), (range.Value, range.Minimum));
        range.SetValue(120);
        Assert.AreEqual(120, table.Widths[0]);
        await Ui.Settle();
        var second = Row(table, 0).Cells.Last();
        Assert.AreEqual(120, second.TransformToVisual(Row(table, 0)).TransformPoint(new(0, 0)).X, 0.6);
    });

    [TestMethod]
    public Task Table_header_scrolls_to_the_side_with_the_rows() => Ui.Run(async app =>
    {
        var table = Table(files);
        table.MinTableWidth = 800;
        await app.Show(table);
        Assert.AreEqual(800, table.TotalWidth);
        table.List.Part<ScrollViewer>("ScrollViewer").ChangeView(200, null, null, true);
        await Ui.Settle();
        Assert.AreEqual(-200, ((Microsoft.UI.Xaml.Media.TranslateTransform)table.Header.RenderTransform).X, 0.6);
    });

    [TestMethod]
    public Task Table_has_the_patterns_of_a_grid() => Ui.Run(async app =>
    {
        var table = Table(files);
        AutomationProperties.SetName(table, "Files");
        await app.Show(table);
        var peer = Peer(table.List);
        Assert.AreEqual(("Files", AutomationControlType.DataGrid), (peer.GetName(), peer.GetAutomationControlType()));
        var grid = Pattern<IGridProvider>(peer, PatternInterface.Grid);
        Assert.AreEqual((3, 2), (grid.RowCount, grid.ColumnCount));
        Assert.IsNotNull(grid.GetItem(1, 1));
        Assert.AreEqual(2, Pattern<ITableProvider>(peer, PatternInterface.Table).GetColumnHeaders().Length);
        var row = peer.GetChildren().First(child => child.GetAutomationControlType() == AutomationControlType.DataItem);
        Assert.AreEqual("notes.md", row.GetName());
        var cell = Peer(Row(table, 1).Cells.Last());
        Assert.AreEqual(("840", "cell"), (cell.GetName(), cell.GetLocalizedControlType()));
        var item = Pattern<IGridItemProvider>(cell, PatternInterface.GridItem);
        Assert.AreEqual((1, 1), (item.Row, item.Column));
        var headers = Pattern<ITableItemProvider>(cell, PatternInterface.TableItem);
        Assert.AreEqual((1, 1), (headers.GetColumnHeaderItems().Length, headers.GetRowHeaderItems().Length));
    });

    [TestMethod]
    public Task Table_shows_the_loading_and_the_empty_state() => Ui.Run(async app =>
    {
        var items = new ObservableCollection<File>();
        var table = Table(items);
        (table.IsLoading, table.LoadingRows, table.Empty) = (true, 4, "No files");
        await app.Show(table);
        Assert.AreEqual(8, table.Part<Border>("LoadingPlace").Descendants().OfType<CfSkeleton>().Count());
        Assert.AreEqual(Visibility.Collapsed, table.Part<ContentPresenter>("EmptyPlace").Visibility);
        table.IsLoading = false;
        Assert.AreEqual(Visibility.Visible, table.Part<ContentPresenter>("EmptyPlace").Visibility);
        items.Add(files[0]);
        await Ui.Settle();
        Assert.AreEqual(Visibility.Collapsed, table.Part<ContentPresenter>("EmptyPlace").Visibility);
        Assert.AreEqual("notes.md", Row(table, 0).TextOf(0));
    });

    [TestMethod]
    public Task Table_with_many_rows_creates_only_the_rows_on_the_screen() => Ui.Run(async app =>
    {
        var table = Table(Enumerable.Range(0, many).Select(index => new File($"file {index}", index)).ToArray());
        (table.Height, table.SelectionMode) = (300, ListViewSelectionMode.Multiple);
        await Show_long(app, table);
        var watch = Stopwatch.StartNew();
        table.Sort = new("Size", true);
        table.ToggleAll();
        await Ui.Settle();
        Assert.IsTrue(watch.Elapsed < TimeSpan.FromSeconds(3), $"{watch.Elapsed}");
        Assert.AreEqual("file 9999", Row(table, 0).TextOf(0));
        Assert.AreEqual(many, table.SelectedItems.Count);
        Assert.IsNotNull(Pattern<IGridProvider>(Peer(table.List), PatternInterface.Grid).GetItem(9000, 0));
        Assert.AreEqual("file 999", Row(table, 9000).TextOf(0));
        // A row that the list uses again has the look of its new place.
        Assert.IsTrue(Row(table, 9000).Check!.IsChecked);
    });

    [TestMethod]
    public Task List_rows_have_lines_and_names() => Ui.Run(async app =>
    {
        var items = new ObservableCollection<string>(["Frankfurt", "Helsinki"]);
        var clicked = "";
        var list = new ListView
        {
            Width = 300,
            ItemsSource = items,
            IsItemClickEnabled = true,
            ItemTemplate = (DataTemplate)Microsoft.UI.Xaml.Markup.XamlReader.Load(
                "<DataTemplate xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' xmlns:cf='using:Cofob.DesignSystem'><cf:CfListItem Label='{Binding}'><cf:CfListItem.Trailing><Button Content='Remove'/></cf:CfListItem.Trailing></cf:CfListItem></DataTemplate>"),
        };
        list.ItemClick += (_, args) => clicked = (string)args.ClickedItem;
        Cf.SetListVariant(list, CfListVariant.Divided);
        await app.Show(list);
        double[] Lines() => [.. Enumerable.Range(0, items.Count).Select(index => ((ListViewItem)list.ContainerFromIndex(index)).BorderThickness.Top)];
        CollectionAssert.AreEqual((double[])[0, 1], Lines());
        items.Insert(0, "Berlin");
        await Ui.Settle();
        CollectionAssert.AreEqual((double[])[0, 1, 1], Lines());
        Assert.AreEqual(ListViewSelectionMode.None, list.SelectionMode);
        var row = Peer(list).GetChildren().First(peer => peer.GetAutomationControlType() == AutomationControlType.ListItem);
        Assert.AreEqual("Berlin", row.GetName());
        Pattern<IInvokeProvider>(row, PatternInterface.Invoke).Invoke();
        await Ui.Settle();
        Assert.AreEqual("Berlin", clicked);
        // The button in the row stays a part of its own.
        Assert.IsTrue(Peer(list.Descendants().OfType<CfListItem>().First()).GetChildren().Any(peer => peer.GetName() == "Remove"));
    });

    [TestMethod]
    public Task List_with_many_rows_creates_only_the_rows_on_the_screen() => Ui.Run(async app =>
    {
        var list = new ListView { Width = 300, Height = 300, ItemsSource = Enumerable.Range(0, many).ToArray() };
        Cf.SetListVariant(list, CfListVariant.Bordered);
        await Show_long(app, list);
        list.ScrollIntoView(9999);
        await Ui.Settle();
        Assert.IsNotNull(list.ContainerFromIndex(many - 1));
    });

    static readonly string folderTemplate = """
        <DataTemplate xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' xmlns:cf='using:Cofob.DesignSystem'>
            <TreeViewItem ItemsSource='{Binding Children}' IsExpanded='True'><cf:CfListItem Label='{Binding Name}' /></TreeViewItem>
        </DataTemplate>
        """;

    static TreeView Tree(object items) => new()
    {
        Width = 300, Height = 400, ItemsSource = items, ItemTemplate = (DataTemplate)Microsoft.UI.Xaml.Markup.XamlReader.Load(folderTemplate),
    };

    static string Show(IEnumerable<Folder> folders) =>
        string.Join(" ", folders.Select(folder => folder.Children.Count > 0 ? $"{folder.Name}({Show(folder.Children)})" : folder.Name));

    [TestMethod]
    public Task Tree_moves_the_selected_item() => Ui.Run(async app =>
    {
        var song = new Folder("song");
        var items = new ObservableCollection<Folder> { new("album", new("intro"), song), new("bonus") };
        var tree = await app.Show(Tree(items));
        Assert.IsFalse(tree.CanDragItems);
        Assert.IsFalse(tree.MoveSelected(CfTreeMove.Up));
        tree.SelectedItem = song;
        await Ui.Settle();
        async Task Move(CfTreeMove move, bool works, string result)
        {
            Assert.AreEqual(works, tree.MoveSelected(move), $"{move}");
            await Ui.Settle();
            Assert.AreEqual(result, Show(items));
            Assert.AreEqual(song, tree.SelectedItem);
        }
        await Move(CfTreeMove.Down, false, "album(intro song) bonus");
        await Move(CfTreeMove.Up, true, "album(song intro) bonus");
        await Move(CfTreeMove.Into, false, "album(song intro) bonus");
        await Move(CfTreeMove.Out, true, "album(intro) song bonus");
        await Move(CfTreeMove.Out, false, "album(intro) song bonus");
        await Move(CfTreeMove.Into, true, "album(intro song) bonus");
    });

    [TestMethod]
    public Task Tree_item_gets_a_new_name() => Ui.Run(async app =>
    {
        var tree = await app.Show(Tree(new ObservableCollection<Folder> { new("arrival") }));
        var item = tree.Descendants().OfType<CfListItem>().Single();
        var names = new List<string>();
        item.Renamed += (_, name) => names.Add(name);
        foreach (var (text, saves) in ((string, bool)[])[("harbor", true), ("sea", false), (" ", true), ("arrival", true)])
        {
            item.IsRenaming = true;
            var field = item.Part<TextBox>("Field");
            Assert.AreEqual((Visibility.Visible, "arrival", "New name"), (field.Visibility, field.Text, AutomationProperties.GetName(field)));
            field.Text = text;
            item.EndRenaming(saves, true);
            Assert.IsFalse(item.IsRenaming);
            Assert.AreEqual(Visibility.Collapsed, field.Visibility);
        }
        CollectionAssert.AreEqual((string[])["harbor"], names);
        Assert.AreEqual("arrival", Peer(tree.Descendants().OfType<TreeViewItem>().Single()).GetName());
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Tree_with_many_items_creates_only_the_items_on_the_screen(CfStyle style) => Ui.Run(async app =>
        await Show_long(app, Tree(Enumerable.Range(0, 100).Select(
            index => new Folder($"folder {index}", [.. Enumerable.Range(0, 99).Select(child => new Folder($"file {child}"))])).ToArray())), style);

    static readonly DateTimeOffset time = new(2026, 7, 14, 8, 41, 7, TimeSpan.Zero);

    [TestMethod]
    public Task Log_shows_the_time_and_the_colors() => Ui.Run(async app =>
    {
        var log = await app.Show(new CfLog { Width = 500, Lines = (CfLogLine[])[new("Queue is full", time, "warn")], Query = "FULL" });
        AutomationProperties.SetName(log, "Server");
        var text = log.Descendants().OfType<RichTextBlock>().Single();
        var runs = ((Paragraph)text.Blocks[0]).Inlines.Cast<Run>().ToArray();
        CollectionAssert.AreEqual((string[])["08:41:07  ", "warn   ", "Queue is full"], runs.Select(run => run.Text).ToArray());
        Assert.AreEqual(((Microsoft.UI.Xaml.Media.Brush)CfResources.Find(log, "CfWarningBrush")).Color(), runs[1].Foreground.Color());
        Assert.AreEqual((26, 4), (text.TextHighlighters[0].Ranges[0].StartIndex, text.TextHighlighters[0].Ranges[0].Length));
        log.TimeZone = "Asia/Tehran";
        Assert.AreEqual("12:11:07  ", ((Run)((Paragraph)text.Blocks[0]).Inlines[0]).Text);
        log.Language = "fa";
        Assert.AreEqual("۱۲:۱۱:۰۷  ", ((Run)((Paragraph)text.Blocks[0]).Inlines[0]).Text);
        Assert.AreEqual("Server", Peer(log.List!).GetName());
    });

    [TestMethod]
    public Task Long_line_of_a_log_continues_with_a_space() => Ui.Run(async app =>
    {
        var log = await app.Show(new CfLog { Width = 200, Lines = (CfLogLine[])[new("Could not send the email to anna@example.com")] });
        var text = log.Descendants().OfType<RichTextBlock>().Single();
        Assert.IsTrue(text.ActualHeight > text.LineHeight * 1.5);
        var first = text.ContentStart.GetPositionAtOffset(3, LogicalDirection.Forward).GetCharacterRect(LogicalDirection.Forward);
        var last = text.ContentEnd.GetCharacterRect(LogicalDirection.Backward);
        Assert.AreEqual(0, text.Blocks[0].ContentStart.GetCharacterRect(LogicalDirection.Forward).X, 1);
        Assert.IsTrue(last.Y > first.Y);
    });

    [TestMethod]
    public Task Log_follows_the_end_only_at_the_end() => Ui.Run(async app =>
    {
        var lines = new ObservableCollection<CfLogLine>(Enumerable.Range(0, many).Select(index => new CfLogLine($"line {index}")));
        var log = new CfLog { Width = 300, Height = 200, Lines = lines };
        await Show_long(app, log);
        var scroller = log.List!.Part<ScrollViewer>("ScrollViewer");
        // The space below the last line can stay outside.
        bool IsAtEnd() => scroller.ScrollableHeight - scroller.VerticalOffset < 8;
        Assert.IsTrue(IsAtEnd(), $"{scroller.VerticalOffset} of {scroller.ScrollableHeight}");
        for (var index = 0; index < 5; index++) lines.Add(new("new"));
        await Ui.Settle();
        Assert.IsTrue(IsAtEnd(), $"{scroller.VerticalOffset} of {scroller.ScrollableHeight}");
        scroller.ChangeView(null, 1000, null, true);
        await Ui.Settle();
        var offset = scroller.VerticalOffset;
        lines.Add(new("new"));
        await Ui.Settle();
        Assert.AreEqual(offset, scroller.VerticalOffset, 1);
        log.ScrollToEnd();
        await Ui.Settle();
        Assert.IsTrue(IsAtEnd(), $"{scroller.VerticalOffset} of {scroller.ScrollableHeight}");
        lines.Add(new("new"));
        await Ui.Settle();
        Assert.IsTrue(IsAtEnd(), $"{scroller.VerticalOffset} of {scroller.ScrollableHeight}");
    });

    [TestMethod]
    public Task Log_copies_the_selected_lines_in_their_order() => Ui.Run(async app =>
    {
        var copied = "";
        var write = CfClipboard.Write;
        CfClipboard.Write = text => copied = text;
        try
        {
            var log = await app.Show(new CfLog { Width = 400, Lines = (CfLogLine[])[new("one", time, "info"), new("two"), new("three")] });
            Assert.IsFalse(log.Press(VirtualKey.C, true));
            log.List!.SelectedItems.Add(log.List.Items[2]);
            log.List.SelectedItems.Add(log.List.Items[0]);
            Assert.IsFalse(log.Press(VirtualKey.C, false));
            Assert.IsTrue(log.Press(VirtualKey.C, true));
            Assert.AreEqual($"08:41:07 info one{Environment.NewLine}three", copied);
        }
        finally
        {
            CfClipboard.Write = write;
        }
    });
}
