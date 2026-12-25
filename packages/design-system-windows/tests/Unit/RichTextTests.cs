using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Windows.System;

namespace Cofob.DesignSystem.Tests;

/// <summary>The text of the editor without a window, and the editor with the real RichEditBox.</summary>
[TestClass]
public class RichTextTests
{
    static RichText Text(string markdown) => RichText.Parse(markdown);

    [TestMethod]
    [DataRow("## Plan\n\n- Write the **notes**\n- [x] Done\n\nSee the [guide](https://example.com/guide).")]
    [DataRow("1. One\n2. Two *slanted* `code`")]
    [DataRow("***both*** **bold *and* more**")]
    [DataRow("snake_case_name and 5 \\* 3")]
    [DataRow("1\\. No list")]
    [DataRow("\\# No heading")]
    [DataRow("[a(b)](<https://example.com/(a>)")]
    [DataRow("``a`b``")]
    public void Markdown_stays_the_same(string markdown) => Assert.AreEqual(markdown, Text(markdown).ToMarkdown());

    [TestMethod]
    [DataRow("> A quote\n> with two lines", "A quote with two lines")]
    [DataRow("```js\none\n\ntwo\n```", "`one`\n\n`two`")]
    [DataRow("- a\n  - b", "- a\n- b")]
    [DataRow("![Lake](lake.png) here", "Lake here")]
    [DataRow("One\n\n\n\nTwo", "One\n\nTwo")]
    public void Of_other_blocks_the_text_stays(string markdown, string expected) => Assert.AreEqual(expected, Text(markdown).ToMarkdown());

    /// <summary>In CommonMark, **a:**b is not bold.</summary>
    [TestMethod]
    public void A_format_before_a_letter_loses_only_its_sign()
    {
        var text = Text("**Note:** text").Replace(5, 6, "", default);
        Assert.AreEqual("Note:text", text.Text);
        Assert.AreEqual("**Note**:text", text.ToMarkdown());
    }

    /// <summary>A person can write any characters in any formats, and the next start of the application must show the same text.</summary>
    [TestMethod]
    public void No_text_is_lost_in_Markdown()
    {
        string[] words = ["a", "Foo", "1.", "-", "#", "*", "_", "[x]", "](", "!", "<b", "&amp;", "\\", ">", "é", "😀", ".", "(", "==", "~~~", "x_y", "|"];
        var random = new Random(1);
        for (var count = 0; count < 5000; count++)
        {
            var (text, runs) = ("", new List<RichTextRun>());
            for (var part = 0; part < 4; part++)
            {
                var word = words[random.Next(words.Length)] + (random.Next(2) == 0 && part < 3 ? " " : "");
                text += word;
                runs.Add(new(word.Length, new(random.Next(4) == 0, random.Next(4) == 0, random.Next(5) == 0, random.Next(6) == 0 ? "https://example.com" : null)));
            }
            var line = new RichTextLine(text, runs, (RichTextKind)(count % 4), count % 4 == 1 ? 2 : 0);
            var markdown = new RichText(new[] { line }).ToMarkdown();
            Assert.AreEqual($"{line.Kind} {text}", string.Join("\n", Text(markdown).Lines.Select(own => $"{own.Kind} {own.Text}")), markdown);
        }
    }

    [TestMethod]
    public void A_new_line_continues_a_list_but_not_a_heading()
    {
        Assert.AreEqual("- one\n- two", Text("- onetwo").Replace(3, 3, "\r", default).ToMarkdown());
        var heading = Text("# Title").Replace(5, 5, "\r", default);
        Assert.AreEqual(RichTextKind.Paragraph, heading.Lines[1].Kind);
        // Both parts of a heading are headings.
        Assert.AreEqual("# Ti\n\n# tle", Text("# Title").Replace(2, 2, "\r", default).ToMarkdown());
        // An empty line comes before the heading.
        Assert.AreEqual(RichTextKind.Paragraph, Text("# Title").Replace(0, 0, "\r", default).Lines[0].Kind);
    }

    [TestMethod]
    public void A_deleted_line_end_joins_the_lines()
    {
        Assert.AreEqual("# OneTwo", Text("# One\n\nTwo").Replace(3, 4, "", default).ToMarkdown());
        var empty = Text("Two").Replace(0, 0, "\r", default).SetKind(1, 1, RichTextKind.Heading, 2);
        Assert.AreEqual("## Two", empty.Replace(0, 1, "", default).ToMarkdown());
    }

    [TestMethod]
    public void Lines_go_between_the_parts_of_a_line()
    {
        var (text, end) = Text("One Two").Replace(4, 4, Text("- a\n- b"));
        Assert.AreEqual("One\n\n- a\n- b\n\nTwo", text.ToMarkdown());
        Assert.AreEqual("b", text.Text[(end - 1)..end]);
        (text, end) = Text("One Two").Replace(4, 7, Text("**2**"));
        Assert.AreEqual("One **2**", text.ToMarkdown());
        Assert.AreEqual(5, end);
    }

    [TestMethod]
    [DataRow("aab", "aaab", 1, 0, 0, "a")]
    [DataRow("aab", "aaab", 3, 2, 0, "a")]
    [DataRow("abc", "ac", 1, 1, 1, "")]
    [DataRow("abc", "xyz", 3, 0, 3, "xyz")]
    [DataRow("", "a", 1, 0, 0, "a")]
    public void The_cursor_says_what_changed(string old, string text, int cursor, int start, int removed, string added) =>
        Assert.AreEqual((start, removed, added), RichText.Diff(old, text, cursor));

    [TestMethod]
    public void A_link_does_not_grow_at_its_end()
    {
        var text = Text("[abc](https://example.com)");
        Assert.IsNotNull(text.StyleFor(1, 1).Link);
        Assert.IsNull(text.StyleFor(3, 3).Link);
        Assert.IsTrue(Text("**abc**").StyleFor(3, 3).IsBold);
    }

    [TestMethod]
    [DataRow("example.com", "https://example.com")]
    [DataRow("name@example.com", "mailto:name@example.com")]
    [DataRow("/notes", "/notes")]
    [DataRow("java\nscript:alert(1)", null)]
    [DataRow("file:///C:/", null)]
    [DataRow(" ", null)]
    public void An_address_is_complete_and_safe(string text, string? expected) =>
        Assert.AreEqual(expected, MarkdownUrl.Complete(text, MarkdownUrl.LinkProtocols));

    static void Type(CfRichTextEditor editor, string text)
    {
        foreach (var letter in text)
        {
            if (letter == '\r') editor.OnKey(VirtualKey.Enter, false, false, false);
            else editor.Input.TextDocument.Selection.TypeText($"{letter}");
        }
    }

    static bool Press(CfRichTextEditor editor, VirtualKey key, bool isShift = false) => editor.OnKey(key, true, isShift, false);

    static string Shown(CfRichTextEditor editor)
    {
        editor.Input.TextDocument.GetText(TextGetOptions.None, out var text);
        return text.TrimEnd('\r').Replace('\r', '\n');
    }

    [TestMethod]
    public Task Typed_text_has_formats() => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor { Header = "Note", Width = 500 });
        var values = new List<string>();
        editor.ValueChanged += (_, value) => values.Add(value);
        editor.FocusInput();
        Type(editor, "## Plan\r- One\rTwo\r\rSome ");
        Assert.IsTrue(Press(editor, VirtualKey.B));
        Assert.IsTrue(editor.IsActive(CfRichTextTools.Bold));
        Type(editor, "bold");
        Press(editor, VirtualKey.B);
        Type(editor, " text");
        Assert.AreEqual("## Plan\n\n- One\n- Two\n\nSome **bold** text", editor.Value);
        Assert.AreEqual("Plan\nOne\nTwo\nSome bold text", Shown(editor));
        await Ui.Settle();
        Assert.AreEqual(editor.Value, values[^1]);

        // The control shows the formats.
        var view = editor.Input.TextDocument;
        Assert.AreEqual(MarkerType.Bullet, view.GetRange(5, 6).ParagraphFormat.ListType);
        Assert.AreEqual(MarkerType.None, view.GetRange(14, 15).ParagraphFormat.ListType);
        Assert.IsGreaterThan(view.GetRange(14, 15).CharacterFormat.Size, view.GetRange(0, 1).CharacterFormat.Size);
        Assert.IsGreaterThan(500, view.GetRange(19, 20).CharacterFormat.Weight);
        Assert.IsLessThan(500, view.GetRange(25, 26).CharacterFormat.Weight);
    });

    [TestMethod]
    public Task A_change_can_be_undone() => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor { Value = "One", Width = 500 });
        Assert.IsFalse(editor.CanUndo);
        editor.Select(3, 0);
        Type(editor, " two three");
        editor.Select(0, 3);
        Press(editor, VirtualKey.I);
        Assert.AreEqual("*One* two three", editor.Value);
        Press(editor, VirtualKey.Z);
        Assert.AreEqual("One two three", editor.Value);
        Press(editor, VirtualKey.Z);
        // A word is one step.
        Assert.AreEqual("One two", editor.Value);
        Assert.AreEqual("One two", Shown(editor).TrimEnd());
        Press(editor, VirtualKey.Y);
        Press(editor, VirtualKey.Z, isShift: true);
        Assert.AreEqual("*One* two three", editor.Value);
        // A new value has no history.
        editor.Value = "New";
        Assert.IsFalse(editor.CanUndo);
        Assert.AreEqual("New", Shown(editor));
    });

    [TestMethod]
    public Task Backspace_ends_a_list_first() => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor { Value = "- One", Width = 500 });
        Assert.IsTrue(editor.OnKey(VirtualKey.Back, false, false, false));
        Assert.AreEqual("One", editor.Value);
        Assert.IsFalse(editor.OnKey(VirtualKey.Back, false, false, false));
        Press(editor, VirtualKey.Number7, isShift: true);
        Assert.AreEqual("1. One", editor.Value);
        Press(editor, VirtualKey.Number8, isShift: true);
        Assert.AreEqual("- One", editor.Value);
        // Ctrl+Alt writes characters, for example with a Polish keyboard.
        Assert.IsFalse(editor.OnKey(VirtualKey.E, true, false, true));
    });

    [TestMethod]
    public Task A_link_has_a_form() => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor { Value = "See the guide", Width = 500 });
        var toolbar = (RichTextToolbar)editor.Toolbar;
        editor.Select(8, 5);
        editor.Toggle(CfRichTextTools.Link);
        await Ui.Settle();
        Assert.IsTrue(toolbar.Form.IsOpen);
        toolbar.Address.Text = "javascript:alert(1)";
        toolbar.Apply();
        Assert.AreEqual("Enter a valid URL.", Cf.GetError(toolbar.Address));
        toolbar.Address.Text = "example.com/guide";
        toolbar.Apply();
        Assert.AreEqual("See the [guide](https://example.com/guide)", editor.Value);
        await Ui.Settle();
        Assert.IsFalse(toolbar.Form.IsOpen);
        editor.Select(10, 0);
        Assert.AreEqual("https://example.com/guide", editor.LinkUrl);
        editor.SetLink(null);
        Assert.AreEqual("See the guide", editor.Value);
    });

    [TestMethod]
    public Task Pasted_Markdown_has_formats() => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor { Width = 500 });
        editor.PasteText("# Title\r\n\r\n- *One*");
        Assert.AreEqual("# Title\n\n- *One*", editor.Value);
        editor.Value = "";
        editor.PasteText("One\r\n\r\nTwo");
        Assert.AreEqual("One\n\nTwo", editor.Value);
        editor.Value = "";
        editor.ReadsPastedMarkdown = false;
        editor.MaxLength = 4;
        editor.PasteText("*One*");
        Assert.AreEqual("*One", editor.Text);
    });

    [TestMethod]
    public Task Formats_and_tools_have_limits() => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor
        {
            Formats = CfRichTextTools.Bold | CfRichTextTools.BulletList, Tools = CfRichTextTools.All, Value = "# *One* **two**", Width = 500,
        });
        var toolbar = (RichTextToolbar)editor.Toolbar;
        Assert.AreEqual("One two", Shown(editor));
        Assert.IsTrue(editor.ToHtml().StartsWith("<p>One <strong>two</strong>"), editor.ToHtml());
        Assert.AreEqual(Visibility.Visible, toolbar.Tool(CfRichTextTools.Bold).Visibility);
        Assert.AreEqual(Visibility.Collapsed, toolbar.Tool(CfRichTextTools.Italic).Visibility);
        Press(editor, VirtualKey.I);
        Assert.IsFalse(editor.IsActive(CfRichTextTools.Italic));
        editor.Tools = CfRichTextTools.None;
        Assert.AreEqual(Visibility.Collapsed, toolbar.Visibility);
        editor.Tools = CfRichTextTools.Bold;
        editor.IsReadOnly = true;
        Assert.AreEqual(Visibility.Collapsed, toolbar.Visibility);
        Press(editor, VirtualKey.B);
        Assert.IsFalse(editor.IsActive(CfRichTextTools.Bold));
        // The application can still change the text.
        editor.Value = "Other";
        Assert.AreEqual("Other", Shown(editor));
        Assert.IsTrue(editor.Input.IsReadOnly);
    });

    [TestMethod]
    public Task The_tools_show_the_formats() => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor { Value = "## A\n\n**b** c", Width = 500 });
        var toolbar = (RichTextToolbar)editor.Toolbar;
        Assert.AreEqual(AutomationControlType.ToolBar, FrameworkElementAutomationPeer.CreatePeerForElement(toolbar).GetAutomationControlType());
        Assert.AreEqual("Formatting", AutomationProperties.GetName(toolbar));
        Assert.AreEqual("Text style, Heading 2", AutomationProperties.GetName(toolbar.Tool(CfRichTextTools.Headings)));
        var bold = (ToggleButton)toolbar.Tool(CfRichTextTools.Bold);
        Assert.IsFalse(bold.IsChecked);
        editor.Select(2, 1);
        await Ui.Settle();
        Assert.IsTrue(bold.IsChecked);
        Assert.AreEqual("Text style, Text", AutomationProperties.GetName(toolbar.Tool(CfRichTextTools.Headings)));
        Assert.IsFalse(toolbar.Tool(CfRichTextTools.Undo).IsEnabled);
        editor.SetHeading(3);
        await Ui.Settle();
        Assert.IsTrue(toolbar.Tool(CfRichTextTools.Undo).IsEnabled);
        Assert.AreEqual("## A\n\n### **b** c", editor.Value);
    });

    [TestMethod]
    public Task It_is_a_field() => Ui.Run(async app =>
    {
        var editor = new CfRichTextEditor { Header = "Report", MaxLength = 10, Name = "Report" };
        Cf.SetIsRequired(editor, true);
        var form = new CfForm { Width = 500 };
        form.Children.Add(editor);
        await app.Show(form);
        var submits = 0;
        form.Submitted += (_, _) => submits++;
        Assert.AreEqual("Report", AutomationProperties.GetName(editor.Input));
        form.Submit();
        Assert.AreEqual(0, submits);
        Assert.AreEqual("Fill in this field.", Cf.GetError(editor));
        Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(editor.Input));
        editor.Value = "**Text**";
        await Ui.Settle();
        Assert.IsTrue(editor.Descendants().OfType<TextBlock>().Any(text => text.Text == "4/10"));
        form.Submit();
        Assert.AreEqual(1, submits);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task The_text_and_the_tools_have_a_box(CfStyle style) => Ui.Run(async app =>
    {
        var editor = await app.Show(new CfRichTextEditor { Header = "Note", Value = "Text", Width = 500 });
        Assert.IsGreaterThan(60, editor.Input.ActualHeight);
        Assert.IsGreaterThan(20, editor.Toolbar.ActualHeight);
        var surface = editor.Descendants().OfType<CfFieldFrame>().Single(frame => frame.Content is StackPanel).Part<Border>("Surface");
        Assert.IsGreaterThan(editor.Input.ActualHeight + editor.Toolbar.ActualHeight - 1, surface.ActualHeight);
    }, style);
}
