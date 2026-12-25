using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem.Tests;

/// <summary>Prose, code blocks, the table of contents, and the cards of posts.</summary>
[TestClass]
public class ContentTests
{
    const char escape = '\u001b';

    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    static string Text(RichTextBlock block) => CfPlainText.Of(block);

    static CfProseItem Item(string text) => new() { Blocks = { new TextBlock { Text = text } } };

    static CfProseRow Row(bool isHeader, params string[] cells)
    {
        var row = new CfProseRow { IsHeader = isHeader };
        foreach (var cell in cells) row.Children.Add(new TextBlock { Text = cell });
        return row;
    }

    [TestMethod]
    public void Bash_has_tokens_and_keeps_its_text()
    {
        const string source = "export PORT=8080\ncurl --silent \"http://localhost:$PORT/health\" | jq .status # Check";
        var tokens = CfSyntax.TokenizeBash(source);
        Assert.AreEqual(source, string.Concat(tokens.Select(token => token.Value)));
        CollectionAssert.AreEqual(
            (CfCodeToken[])
            [
                new("export", CfCodeTokenKind.Command), new(" "), new("PORT=8080", CfCodeTokenKind.Variable), new("\n"),
                new("curl", CfCodeTokenKind.Command), new(" "), new("--silent", CfCodeTokenKind.Option), new(" "),
                new("\"http://localhost:$PORT/health\"", CfCodeTokenKind.String), new(" "), new("|", CfCodeTokenKind.Operator), new(" "),
                new("jq", CfCodeTokenKind.Command), new(" .status "), new("# Check", CfCodeTokenKind.Comment),
            ],
            tokens.ToArray());
    }

    [TestMethod]
    [DataRow("1,4-6", "1 4 5 6")]
    [DataRow("6-4, 2", "2")]
    [DataRow("a, -3, 7", "7")]
    [DataRow("", "")]
    public void Marked_lines_ignore_wrong_parts(string ranges, string lines) => Assert.AreEqual(lines, string.Join(' ', CfSyntax.Lines(ranges).Order()));

    [TestMethod]
    public void Marked_lines_have_a_limit() => Assert.HasCount(10_000, CfSyntax.Lines("1-999999999"));

    [TestMethod]
    public void Terminal_text_reads_colors_and_safe_links()
    {
        var tokens = CfTerminalText.Read($"{escape}[32mok{escape}[0m {escape}[1;38;5;196mred{escape}[m {escape}]8;;https://a.example{escape}\\link{escape}]8;;{escape}\\");
        CollectionAssert.AreEqual((string[])["ok", " ", "red", " ", "link"], tokens.Select(token => token.Text).ToArray());
        Assert.AreEqual(2, tokens[0].Style.Foreground);
        Assert.AreEqual(196, tokens[2].Style.Foreground);
        Assert.IsTrue(tokens[2].Style.Bold);
        Assert.IsNull(tokens[3].Style.Foreground);
        Assert.AreEqual("https://a.example", tokens[4].Link);
    }

    [TestMethod]
    [DataRow("a\u001b[2Jb\u001b[10;5Hc", "abc")]
    [DataRow("a\u001b]0;title\u0007b", "ab")]
    [DataRow("a\u001b]0;no end", "a0;no end")]
    [DataRow("a\u001bPdata\u001b\\b\rc\u0008", "abc")]
    [DataRow("\u001b", "")]
    public void Terminal_text_drops_other_codes(string source, string text) =>
        Assert.AreEqual(text, string.Concat(CfTerminalText.Read(source).Select(token => token.Text)));

    [TestMethod]
    [DataRow("javascript:alert(1)")]
    [DataRow("file:///C:/Windows")]
    [DataRow("/relative")]
    public void Terminal_text_drops_other_links(string link) =>
        Assert.IsNull(CfTerminalText.Read($"{escape}]8;;{link}\u0007text{escape}]8;;\u0007")[0].Link);

    [TestMethod]
    [DataRow(ElementTheme.Light, "Light")]
    [DataRow(ElementTheme.Dark, "Default")]
    public Task Terminal_colors_come_from_the_mode_of_the_control(ElementTheme mode, string theme) => Ui.Run(async app =>
    {
        var terminal = new CfTerminalCodeBlock { Entries = new CfTerminalEntry[] { new("npm test", $"{escape}[32mok{escape}[0m done") }, Width = 400 };
        await app.Show(new Grid { RequestedTheme = mode, Children = { terminal } });
        var output = terminal.Descendants().OfType<RichTextBlock>().Last(block => Text(block).Contains("done"));
        var first = (Run)((Paragraph)output.Blocks[0]).Inlines[0];
        var expected = ((Brush)((ResourceDictionary)app.Theme.MergedDictionaries[0].ThemeDictionaries[theme])["CfTerminalForeground2Brush"]).Color();
        Assert.AreEqual(expected, first.Foreground.Color());
    });

    [TestMethod]
    [DataRow(CfDensity.Compact)]
    [DataRow(CfDensity.Comfortable)]
    [DataRow(CfDensity.Dense)]
    public Task Code_block_shows_all_lines(CfDensity density) => Ui.Run(async app =>
    {
        app.Theme.Density = density;
        var block = await app.Show(new CfCodeBlock { Code = "one\ntwo\nthree", LanguageName = "yaml", ShowLineNumbers = true, HighlightLines = "2", Width = 400 });
        var text = block.Part<RichTextBlock>("CodeText");
        var bottom = text.TransformToVisual(block.Part<Grid>("CodePlace")).TransformPoint(new(0, 0)).Y + 3 * app.Number("CfCodeBlockLine");
        Assert.IsLessThanOrEqualTo(block.Part<Grid>("CodePlace").ActualHeight, bottom);
        Assert.IsGreaterThan(2.5 * app.Number("CfCodeBlockLine"), text.ActualHeight);
        Assert.AreEqual("  1\n  2\n  3", block.Part<TextBlock>("Numbers").Text);
        Assert.HasCount(1, block.Part<Canvas>("Marks").Children);
        Assert.AreEqual("yaml code", Peer(block).GetName());
        Assert.IsFalse(block.Part<ScrollViewer>("Scroller").IsTabStop);
    });

    [TestMethod]
    public Task Code_block_scrolls_a_long_line_with_the_keyboard() => Ui.Run(async app =>
    {
        var block = await app.Show(new CfCodeBlock { Code = new('x', 300), Title = "a.txt", Width = 300 });
        await Ui.Settle();
        var scroller = block.Part<ScrollViewer>("Scroller");
        Assert.IsTrue(scroller.IsTabStop);
        Assert.AreEqual("a.txt", AutomationProperties.GetName(scroller));
    });

    [TestMethod]
    public Task Code_block_changes_its_file() => Ui.Run(async app =>
    {
        var block = await app.Show(new CfCodeBlock { Files = new CfCodeFile[] { new("a.txt", "first"), new("b.txt", "second") }, Width = 400 });
        Assert.AreEqual("first", Text(block.Part<RichTextBlock>("CodeText")));
        block.Part<CfTabs>("Files").SelectedIndex = 1;
        await Ui.Settle();
        Assert.AreEqual("second", Text(block.Part<RichTextBlock>("CodeText")));
        Assert.AreEqual("second", block.Descendants().OfType<CfCodeCopyButton>().Single().Value);
    });

    [TestMethod]
    public Task Code_block_ignores_a_highlighter_that_changes_the_text() => Ui.Run(async app =>
    {
        var block = await app.Show(new CfCodeBlock { Code = "same", Highlighter = (_, _) => new CfCodeToken[] { new("other") }, Width = 400 });
        Assert.AreEqual("same", Text(block.Part<RichTextBlock>("CodeText")));
    });

    [TestMethod]
    public Task Prose_list_has_positions_and_task_names() => Ui.Run(async app =>
    {
        var done = Item("Write the draft");
        done.IsDone = true;
        var list = new CfProseList { IsNumbered = true, Start = 3, Children = { Item("First"), done } };
        await app.Show(new CfProse { Width = 400, Children = { list } });
        Assert.AreEqual(AutomationControlType.List, Peer(list).GetAutomationControlType());
        Assert.AreEqual(2, AutomationProperties.GetPositionInSet(done));
        Assert.AreEqual(2, AutomationProperties.GetSizeOfSet(done));
        Assert.AreEqual("Completed: Write the draft", Peer(done).GetName());
        Assert.AreEqual("First", Peer(list.Children[0]).GetName());
        Assert.IsTrue(list.Descendants().OfType<TextBlock>().Any(text => text.Text == "3."));
    });

    [TestMethod]
    public Task Prose_table_is_a_grid_for_assistive_technology() => Ui.Run(async app =>
    {
        var table = new CfProseTable { IsFramed = true, Rows = { Row(true, "Command", "Result"), Row(false, "save", "Saves the file") } };
        await app.Show(new CfProse { Width = 400, Children = { table } });
        var peer = table.Descendants().OfType<FrameworkElement>().Select(Peer).First(peer => peer?.GetAutomationControlType() == AutomationControlType.Table);
        var grid = (IGridProvider)peer.GetPattern(PatternInterface.Grid);
        Assert.AreEqual(2, grid.RowCount);
        Assert.AreEqual(2, grid.ColumnCount);
        Assert.HasCount(2, ((ITableProvider)grid).GetColumnHeaders());
        var cells = peer.GetChildren();
        CollectionAssert.AreEqual((string[])["Command", "Result", "save", "Saves the file"], cells.Select(cell => cell.GetName()).ToArray());
        var item = (IGridItemProvider)cells[3].GetPattern(PatternInterface.GridItem);
        Assert.AreEqual((1, 1), (item.Row, item.Column));
        // The frame fills the width of the text.
        Assert.AreEqual(400, table.ActualWidth, 1);
        Assert.AreEqual(398, table.Rows[0].ActualSize.X, 1);
    });

    [TestMethod]
    [DataRow(true)]
    [DataRow(false)]
    public Task Prose_makes_space_for_a_picture_in_a_text(bool isInSpan) => Ui.Run(async app =>
    {
        // The height of a line from its baseline was below zero, which stops the application.
        Inline picture = new InlineUIContainer { Child = new Border { Width = 60, Height = 120 } };
        if (isInSpan) picture = new Span { Inlines = { picture } };
        var mixed = new CfProseText { Blocks = { new Paragraph { Inlines = { new Run { Text = "A " }, picture, new Run { Text = " in the text." } } } } };
        await app.Show(new CfProse { Width = 400, Children = { mixed } });
        Assert.IsGreaterThanOrEqualTo(120, mixed.ActualHeight);
        Assert.IsLessThan(160, mixed.ActualHeight);
    });

    [TestMethod]
    public Task Prose_can_have_no_text() => Ui.Run(async app =>
    {
        var none = new CfProseText();
        var empty = new CfProseText { Blocks = { new Paragraph() } };
        await app.Show(new CfProse { Width = 400, Children = { none, empty } });
        Assert.IsLessThanOrEqualTo(30, none.ActualHeight);
        Assert.IsLessThanOrEqualTo(30, empty.ActualHeight);
    });

    [TestMethod]
    public Task Prose_puts_a_text_with_code_on_the_same_line_as_other_text() => Ui.Run(async app =>
    {
        var code = new Run { Text = "code" };
        CfProseText.SetIsCode(code, true);
        var plain = new CfProseText { Blocks = { new Paragraph { Inlines = { new Run { Text = "Text" } } } } };
        var mixed = new CfProseText { Blocks = { new Paragraph { Inlines = { new Run { Text = "Text " }, code } } } };
        await app.Show(new CfProse { Width = 400, Children = { plain, mixed } });
        Assert.AreEqual(plain.ActualHeight, mixed.ActualHeight, 0.6);
        Assert.AreEqual(Baseline(plain), Baseline(mixed), 0.6);

        static double Baseline(CfProseText text) => text.Text.TransformToVisual(text).TransformPoint(default).Y + text.Text.BaselineOffset;
    });

    [TestMethod]
    public Task Contents_make_the_section_of_a_click_active() => Ui.Run(async app =>
    {
        TextBlock first = new() { Text = "First" }, second = new() { Text = "Second" };
        var contents = new CfTableOfContents
        {
            Items = { new() { Label = "First", Target = first, Children = { new() { Label = "Second", Target = second } } } },
        };
        List<string?> active = [];
        contents.ActiveItemChanged += (_, item) => active.Add(item?.Label);
        await app.Show(new ScrollViewer { Height = 200, Content = new StackPanel { Children = { contents, first, second } } });
        var links = contents.Descendants().OfType<Button>().ToArray();
        CollectionAssert.AreEqual((string[])["First", "Second"], links.Select(link => Peer(link).GetName()).ToArray());
        Assert.AreEqual(2, AutomationProperties.GetLevel(links[1]));
        Ui.Click(links[1]);
        await Ui.Settle();
        Assert.AreEqual("Second", contents.ActiveItem?.Label);
        Assert.AreEqual("Second", active[^1]);
        Ui.Click(links[0]);
        await Ui.Settle();
        Assert.AreEqual("First", contents.ActiveItem?.Label);
    });

    [TestMethod]
    public Task Contents_follow_the_scroll_position() => Ui.Run(async app =>
    {
        TextBlock[] targets = [new() { Text = "First", Height = 300 }, new() { Text = "Second", Height = 300 }, new() { Text = "Third", Height = 300 }];
        var contents = new CfTableOfContents();
        var sections = new StackPanel();
        foreach (var target in targets)
        {
            contents.Items.Add(new() { Label = target.Text, Target = target });
            sections.Children.Add(target);
        }
        var scroller = new ScrollViewer { Height = 200, Content = sections };
        await app.Show(new StackPanel { Children = { contents, scroller } });
        Assert.AreEqual("First", contents.ActiveItem?.Label);
        scroller.ChangeView(null, 320, null, true);
        await Ui.Settle();
        Assert.AreEqual("Second", contents.ActiveItem?.Label);
        scroller.ChangeView(null, 700, null, true);
        await Ui.Settle();
        Assert.AreEqual("Third", contents.ActiveItem?.Label);
    });

    [TestMethod]
    public Task Sticky_side_follows_the_scroll_position() => Ui.Run(async app =>
    {
        var side = new Border { Height = 100, VerticalAlignment = VerticalAlignment.Top };
        CfSplit.SetIsSide(side, true);
        var split = new CfSplit { IsSideSticky = true, Width = 900, Children = { side, new Border { Height = 900 } } };
        var scroller = new ScrollViewer { Height = 200, Content = split };
        await app.Show(scroller);
        Assert.AreEqual(0, Top(), 1);
        scroller.ChangeView(null, 300, null, true);
        await Ui.Settle();
        Assert.AreEqual(0, Top(), 1);
        scroller.ChangeView(null, 0, null, true);
        await Ui.Settle();
        Assert.AreEqual(0, Top(), 1);

        double Top() => side.TransformToVisual(scroller).TransformPoint(default).Y;
    });

    [TestMethod]
    public Task Post_cards_are_one_link() => Ui.Run(async app =>
    {
        var post = new CfPost { Title = "Backups", Description = "How I test them.", Published = "2 July 2026", Tags = { "tools" } };
        CfPostLink[] cards = [new CfPostCard { Post = post }, new CfLatestPostCard { Post = post }, new CfSearchResultCard { Post = post, Query = "back" }];
        foreach (var card in cards)
        {
            card.Width = 600;
            await app.Show(card);
            var peer = Peer(card);
            Assert.AreEqual("Backups", peer.GetName());
            Assert.AreEqual(AutomationControlType.Hyperlink, peer.GetAutomationControlType());
            Assert.AreEqual("How I test them.", peer.GetFullDescription());
            // A tag has a hidden button that removes it.
            Assert.IsFalse(card.Descendants().OfType<Control>().Any(part => part.IsTabStop && part.Visibility == Visibility.Visible));
            var clicks = 0;
            card.Click += (_, _) => clicks++;
            Ui.Click(card);
            await Ui.Settle();
            Assert.AreEqual(1, clicks);
        }
        Assert.AreEqual(4, cards[2].Descendants().OfType<TextBlock>().Single(text => text.Text == "Backups").TextHighlighters.Single().Ranges.Single().Length);
    });

    [TestMethod]
    public Task Figure_has_its_caption_as_name() => Ui.Run(async app =>
    {
        var figure = await app.Show(new CfFigure { Caption = "The lake in July.", Number = "1", Content = new Border { Height = 20 }, Width = 300 });
        Assert.AreEqual("Figure 1. The lake in July.", Peer(figure).GetName());
        figure.CaptionPosition = CfCaptionPosition.Top;
        await Ui.Settle();
        Assert.IsLessThan(Top("Presenter"), Top("CaptionPlace"));

        double Top(string part) => figure.Part<FrameworkElement>(part).TransformToVisual(figure).TransformPoint(default).Y;
    });
}
