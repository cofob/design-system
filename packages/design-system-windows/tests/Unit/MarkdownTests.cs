using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class MarkdownTests
{
    static readonly string[] web = ["http", "https", "mailto", "tel"];

    static CfProse Prose(CfMarkdown markdown) => markdown.Children.OfType<CfProse>().Single();

    static string Text(CfMarkdown markdown) => CfPlainText.Of(markdown);

    static IEnumerable<Inline> Inlines(IEnumerable<Inline> inlines) =>
        inlines.SelectMany(inline => inline is Span span ? Inlines(span.Inlines).Prepend(span) : new[] { inline });

    static Inline[] Inlines(DependencyObject root) => root.Descendants().Prepend(root).SelectMany(element => element switch
    {
        RichTextBlock text => text.Blocks.OfType<Paragraph>().SelectMany(paragraph => Inlines(paragraph.Inlines)),
        TextBlock text => Inlines(text.Inlines),
        _ => [],
    }).ToArray();

    static Hyperlink[] Links(DependencyObject root) => Inlines(root).OfType<Hyperlink>().ToArray();

    static Task<CfMarkdown> Show(Ui.App app, string source, Action<CfMarkdown>? change = null)
    {
        var markdown = new CfMarkdown { Source = source, Width = 500 };
        change?.Invoke(markdown);
        return app.Show(markdown);
    }

    [TestMethod]
    [DataRow("https://a.example", true)]
    [DataRow("HTTPS://a.example", true)]
    [DataRow("mailto:a@b.example", true)]
    [DataRow("/status", true)]
    [DataRow("#section", true)]
    [DataRow("page?x=a:b", true)]
    [DataRow("//a.example/x", true)]
    [DataRow("javascript:alert(1)", false)]
    [DataRow("java\nscript:alert(1)", false)]
    [DataRow("\u200bjavascript:alert(1)", false)]
    [DataRow("file:///C:/Windows/notepad.exe", false)]
    [DataRow("C:\\Windows\\notepad.exe", false)]
    [DataRow("ms-settings:privacy", false)]
    public void Only_some_protocols_are_allowed(string url, bool isAllowed) => Assert.AreEqual(isAllowed, MarkdownUrl.IsAllowed(url, web));

    [TestMethod]
    [DataRow("//server/share", "https://server/share")]
    [DataRow("\\\\server\\share", "https://server/share")]
    [DataRow("/status", null)]
    [DataRow("mailto:a@b.example", "mailto:a@b.example")]
    public void A_network_folder_is_never_an_address(string url, string? address) => Assert.AreEqual(address, MarkdownUrl.Absolute(url, web)?.ToString());

    [TestMethod]
    public void Code_meta_has_a_title_and_lines()
    {
        Assert.AreEqual(new("theme.js", "2,4-6"), MarkdownCodeMeta.Read("title=\"theme.js\" {2,4-6}"));
        Assert.AreEqual(new("a b", ""), MarkdownCodeMeta.Read("title='a b'"));
        Assert.AreEqual(new("", ""), MarkdownCodeMeta.Read(null));
    }

    [TestMethod]
    public Task Blocks_become_the_components() => Ui.Run(async app =>
    {
        var markdown = await Show(app, "# Title\n\nText\n\n- one\n- two\n\n> Quote\n\n| A | B |\n| - | -: |\n| 1 | 2 |\n\n---\n\n~~~js title=\"a.js\" {2}\none\ntwo\n~~~");
        CollectionAssert.AreEqual(
            (Type[])[typeof(TextBlock), typeof(CfProseText), typeof(CfProseList), typeof(CfProseQuote), typeof(CfProseTable), typeof(CfSeparator), typeof(CfCodeBlock)],
            Prose(markdown).Children.Select(child => child.GetType()).ToArray());
        Assert.AreEqual(1, Cf.GetHeading((TextBlock)Prose(markdown).Children[0]));
        var table = (CfProseTable)Prose(markdown).Children[4];
        Assert.HasCount(2, table.Rows);
        Assert.IsTrue(((CfProseRow)table.Rows[0]).IsHeader);
        Assert.AreEqual(TextAlignment.End, table.Descendants().OfType<CfProseText>().Last().TextAlignment);
        var code = (CfCodeBlock)Prose(markdown).Children[6];
        Assert.AreEqual(("one\ntwo", "js", "a.js", "2"), (code.Code.ReplaceLineEndings("\n"), code.LanguageName, code.Title, code.HighlightLines));
    });

    [TestMethod]
    public Task Text_has_its_styles() => Ui.Run(async app =>
    {
        var markdown = await Show(app, "**strong** _weak_ ~~old~~ `code` &copy; a\nb  \nc");
        Assert.AreEqual("strong weak old code © a b c", Text(markdown));
        var inlines = Inlines(markdown);
        Assert.AreEqual(Windows.UI.Text.FontStyle.Italic, inlines.OfType<Run>().Single(run => run.Text == "weak").FontStyle);
        Assert.IsTrue(CfProseText.GetIsCode(inlines.OfType<Run>().Single(run => run.Text == "code")));
        Assert.IsTrue(inlines.OfType<Span>().Any(span => span.TextDecorations == Windows.UI.Text.TextDecorations.Strikethrough));
        Assert.HasCount(1, inlines.OfType<LineBreak>().ToArray());
        markdown.HasLineBreaks = true;
        await Ui.Settle();
        Assert.HasCount(2, Inlines(markdown).OfType<LineBreak>().ToArray());
    });

    [TestMethod]
    public Task Tasks_have_a_state() => Ui.Run(async app =>
    {
        var markdown = await Show(app, "- [x] Fertig\n- [ ] Spaeter", markdown => markdown.Labels = new() { TaskDone = "Erledigt" });
        var items = markdown.Descendants().OfType<CfProseItem>().ToArray();
        CollectionAssert.AreEqual((bool?[])[true, false], items.Select(item => item.IsDone).ToArray());
        Assert.AreEqual("Erledigt: Fertig", FrameworkElementAutomationPeer.CreatePeerForElement(items[0]).GetName());
    });

    [TestMethod]
    public Task Links_have_only_allowed_addresses() => Ui.Run(async app =>
    {
        const string source = "[a](https://a.example/x) [b](javascript:alert) [c](/status) [d](ms-settings:x) www.d.example me@e.example <https://f.example>";
        var markdown = await Show(app, source);
        CollectionAssert.AreEqual(
            (string[])["https://a.example/x", "http://www.d.example/", "mailto:me@e.example", "https://f.example/"],
            Links(markdown).Select(link => link.NavigateUri.ToString()).ToArray());
        Assert.AreEqual("a b c d www.d.example me@e.example https://f.example", Text(markdown));
        // The application opens the links, also relative ones.
        markdown.OpenLink = _ => { };
        markdown.LinkProtocols = new[] { "https" };
        await Ui.Settle();
        Assert.HasCount(3, Links(markdown));
        Assert.IsTrue(Links(markdown).All(link => link.NavigateUri is null));
        markdown.TransformLinkUrl = _ => null;
        await Ui.Settle();
        Assert.IsEmpty(Links(markdown));
    });

    [TestMethod]
    public Task Html_is_text_or_is_omitted() => Ui.Run(async app =>
    {
        const string source = "<img src=x onerror=alert(1)> **Hello!**\n\n<div>\nBlock\n</div>";
        var markdown = await Show(app, source);
        StringAssert.Contains(Text(markdown), "<img src=x onerror=alert(1)> Hello!");
        StringAssert.Contains(Text(markdown), "<div>");
        markdown.Html = CfMarkdownHtml.Omit;
        await Ui.Settle();
        Assert.AreEqual("Hello!", Text(markdown).Trim());
    });

    [TestMethod]
    public Task Images_need_an_allowed_address() => Ui.Run(async app =>
    {
        List<CfMarkdownImage> made = [];
        var markdown = await Show(app, "![Fox](https://a.example/fox.png \"T\") ![File](file:///C:/fox.png) ![Relative](fox.png)", markdown => markdown.Components = new()
        {
            Image = image =>
            {
                made.Add(image);
                return new Border { Width = 10, Height = 10 };
            },
        });
        CollectionAssert.AreEqual((CfMarkdownImage[])[new("https://a.example/fox.png", "Fox", "T"), new("fox.png", "Relative", "")], made.Select(image => image with { Title = image.Title ?? "" }).ToArray());
        StringAssert.Contains(Text(markdown), "File");
        made.Clear();
        markdown.Features &= ~CfMarkdownFeatures.Images;
        await Ui.Settle();
        Assert.IsEmpty(made);
        Assert.AreEqual("Fox File Relative", Text(markdown));
    });

    [TestMethod]
    public Task Without_features_the_syntax_is_text() => Ui.Run(async app =>
    {
        var markdown = await Show(app, "| a | b |\n| - | - |\n\n~~x~~ www.example.com a@b.example\n\n- [x] Task[^1]\n\n[^1]: Note", markdown => markdown.Features = CfMarkdownFeatures.None);
        Assert.IsEmpty(markdown.Descendants().OfType<CfProseTable>().ToArray());
        Assert.IsEmpty(Links(markdown));
        StringAssert.Contains(Text(markdown), "~~x~~ www.example.com a@b.example");
        Assert.IsNull(markdown.Descendants().OfType<CfProseItem>().Single().IsDone);
    });

    [TestMethod]
    public Task Footnotes_have_numbers_and_links_back() => Ui.Run(async app =>
    {
        var markdown = await Show(app, "One[^b] and two[^a] and one[^b].\n\n[^a]: Second note.\n[^b]: First note.");
        var links = Links(markdown);
        CollectionAssert.AreEqual(
            (string[])["Footnote 1", "Footnote 2", "Footnote 1", "Back to reference 1", "Back to reference 1", "Back to reference 2"],
            links.Select(AutomationProperties.GetName).ToArray());
        var items = markdown.Descendants().OfType<CfProseItem>().ToArray();
        Assert.HasCount(2, items);
        StringAssert.Contains(CfPlainText.Of(items[0]), "First note.");
        var prose = markdown.Descendants().OfType<CfProse>().Single(prose => prose.IsNote);
        Assert.AreEqual("Footnotes", FrameworkElementAutomationPeer.CreatePeerForElement(prose).GetName());
        Assert.AreEqual(app.Number("CfFontSm"), items[0].Descendants().OfType<RichTextBlock>().First().FontSize);
    });

    [TestMethod]
    public Task Headings_have_ids_for_links_and_contents() => Ui.Run(async app =>
    {
        var changes = 0;
        var markdown = new CfMarkdown { Source = "## Fix `a`!\n\n> ## Install\n\n## Install\n\n[Up](#install-1) [None](#other)", HeadingOffset = 1, Width = 500 };
        markdown.HeadingsChanged += (_, _) => changes++;
        CollectionAssert.AreEqual((string[])["fix-a", "install", "install-1"], markdown.Headings.Select(heading => heading.Id).ToArray());
        await app.Show(markdown);
        Assert.AreEqual("Fix a!", markdown.Headings[0].Text);
        Assert.IsTrue(markdown.Headings.All(heading => heading.Level == 3 && heading.Target.IsLoaded));
        Assert.HasCount(1, Links(markdown));
        Assert.IsTrue(markdown.ShowHeading("install-1"));
        Assert.IsFalse(markdown.ShowHeading("other"));
        Assert.AreEqual(1, changes);
        markdown.Source += "\n\nMore text.";
        await Ui.Settle();
        Assert.AreEqual(1, changes);
        markdown.Source = "## New";
        await Ui.Settle();
        Assert.AreEqual(2, changes);
    });

    [TestMethod]
    public Task Longer_text_keeps_the_finished_elements() => Ui.Run(async app =>
    {
        const string source = "### Answer\n\nThe build has **two** steps:\n\n1. Compile.\n2. Build.\n\n~~~bash\nnpm run build\nnpm run build:site\n~~~\n\nDone.";
        var markdown = await Show(app, source[..40]);
        var heading = Prose(markdown).Children[0];
        UIElement? code = null;
        for (var length = 40; length <= source.Length; length += 3)
        {
            markdown.Source = source[..length];
            await Task.Delay(5);
            Assert.AreSame(heading, Prose(markdown).Children[0]);
            var now = Prose(markdown).Children.OfType<CfCodeBlock>().FirstOrDefault();
            if (code is not null) Assert.AreSame(code, now);
            code = now;
        }
        markdown.Source = source;
        await Ui.Settle();
        var whole = await Show(app, source);
        Assert.AreEqual(Text(whole), Text(markdown));
        CollectionAssert.AreEqual(Prose(whole).Children.Select(child => child.GetType()).ToArray(), Prose(markdown).Children.Select(child => child.GetType()).ToArray());
        Assert.AreEqual("npm run build\nnpm run build:site", Prose(markdown).Children.OfType<CfCodeBlock>().Single().Code.ReplaceLineEndings("\n"));
        // A change in the middle replaces only its block.
        var last = Prose(markdown).Children[^1];
        markdown.Source = source.Replace("two", "2");
        await Ui.Settle();
        Assert.AreSame(heading, Prose(markdown).Children[0]);
        Assert.AreSame(last, Prose(markdown).Children[^1]);
        StringAssert.Contains(Text(markdown), "has 2 steps");
    });

    [TestMethod]
    public Task Inline_text_has_one_line() => Ui.Run(async app =>
    {
        var markdown = await Show(app, "# Fix the **crash** in `parse()`\n\n- now", markdown => markdown.IsInline = true);
        Assert.IsInstanceOfType<CfProseText>(markdown.Children.Single());
        Assert.AreEqual("# Fix the crash in parse() - now", Text(markdown));
    });

    [TestMethod]
    [DataRow(">", 200)]
    [DataRow("- ", 60)]
    [DataRow(">", 100)]
    [DataRow("[", 5000)]
    [DataRow("**a *b ", 200)]
    public Task Deep_text_stays_readable(string part, int count) => Ui.Run(async app =>
    {
        var markdown = await Show(app, string.Concat(Enumerable.Repeat(part, count)) + "end");
        StringAssert.Contains(Text(markdown), "end");
        // Each sign of the text is still there.
        if (part == "[") Assert.AreEqual(count, Text(markdown).Count(letter => letter == '['));
        markdown.Source = "Short";
        await Ui.Settle();
        Assert.AreEqual("Short", Text(markdown));
    });

    [TestMethod]
    public Task Headings_come_in_each_density() => Ui.Run(async app =>
    {
        foreach (var density in Enum.GetValues<CfDensity>())
        {
            app.Theme.Density = density;
            var markdown = await Show(app, "# One\n\n## Two\n\n### Three\n\n#### Four");
            Assert.HasCount(4, markdown.Headings);
        }
    });

    [TestMethod]
    public Task Own_components_replace_quotes_and_code() => Ui.Run(async app =>
    {
        var markdown = await Show(app, "> Quote\n\n~~~js x\ncode\n~~~", markdown => markdown.Components = new()
        {
            Quote = children => new Border { Child = children.Single() },
            Code = code => new TextBlock { Text = $"{code.Language}|{code.Meta}|{code.Code}" },
        });
        Assert.IsInstanceOfType<Border>(Prose(markdown).Children[0]);
        Assert.AreEqual("js|x|code", ((TextBlock)Prose(markdown).Children[1]).Text);
    });
}
