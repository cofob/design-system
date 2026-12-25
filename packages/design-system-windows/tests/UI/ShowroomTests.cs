using System.Text.Json;
using Cofob.Gallery;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.Core.Input;
using FlaUI.Core.Tools;
using FlaUI.Core.WindowsAPI;

namespace Cofob.DesignSystem.UITests;

/// <summary>The documentation in the gallery. The tests need docs.json, see tools/native-docs.</summary>
[TestClass]
public class ShowroomTests
{
    sealed record Shown(string Name, string[] Headings, string[] Texts, string[] Codes, string Api);

    static async Task Run(params string[] arguments)
    {
        var errors = await Gallery.RunOnce(TimeSpan.FromMinutes(4), arguments);
        Assert.AreEqual("", errors);
    }

    [TestMethod]
    [Timeout(300_000)]
    public async Task Every_component_has_a_page()
    {
        var file = Path.GetTempFileName();
        await Run("--background", "300", "--documentation", file);
        var pages = JsonSerializer.Deserialize<Shown[]>(File.ReadAllText(file), JsonSerializerOptions.Web)!.ToDictionary(page => page.Name);
        File.Delete(file);
        using var docs = JsonDocument.Parse(File.ReadAllText(Path.Combine(Gallery.Folder, "Assets", "docs.json")));
        var errors = new List<string>();
        void Check(bool isTrue, string error)
        {
            if (!isTrue) errors.Add(error);
        }

        foreach (var component in docs.RootElement.GetProperty("groups").EnumerateArray().SelectMany(group => group.GetProperty("components").EnumerateArray()))
        {
            var name = component.GetProperty("name").GetString()!;
            var page = pages[name];
            Check(page.Headings.FirstOrDefault() == $"1 {name}", $"{name}: no title");
            Check(page.Texts.Contains(Text(component.GetProperty("description"))), $"{name}: no description");
            var state = component.GetProperty("states")[0];
            if (state.GetProperty("state").GetString() != "done")
            {
                Check(state.GetProperty("state").GetString() == "planned" || page.Texts.Contains($"Not available on Windows. {Text(state.GetProperty("reason"))}"), $"{name}: no reason");
                continue;
            }
            if (component.TryGetProperty("use", out var use)) Check(page.Texts.Contains(Text(use)), $"{name}: no use");
            var examples = component.GetProperty("examples").EnumerateArray().ToArray();
            foreach (var example in examples)
            {
                var title = example.GetProperty("title").GetString();
                Check(page.Headings.Contains($"3 {title}"), $"{name}: no example {title}");
                Check(page.Codes.Contains(string.Join("\n", example.GetProperty("code").EnumerateArray().Select(part => part.GetProperty("text").GetString()))), $"{name}: no code of {title}");
            }
            Check(examples.Length > 0 && page.Headings.Contains("2 Examples"), $"{name}: no examples");
            // A control of WinUI without an addition of the package has no API here.
            var api = component.TryGetProperty("api", out var code) ? code.GetProperty("text").GetString() : "";
            Check(page.Headings.Contains("2 API") == (api != "") && page.Api == api, $"{name}: no API");
        }
        Assert.IsEmpty(errors, string.Join('\n', errors.Take(20)));

        var foundations = docs.RootElement.GetProperty("foundations");
        var tokens = ((string[])["colors", "sizes"]).SelectMany(kind => foundations.GetProperty(kind).EnumerateArray())
            .SelectMany(group => group.GetProperty("tokens").EnumerateArray()).Select(token => token.GetProperty("name").GetString()!);
        Assert.IsEmpty(tokens.Except(pages["Foundations"].Texts).ToArray(), "Tokens without a row");

        static string Text(JsonElement spans) => string.Concat(spans.EnumerateArray().Select(span => span.GetProperty("text").GetString()));
    }

    public static IEnumerable<object[]> Pictures => PageNames.Showroom.Select(name => new object[] { name });

    static Task? pictures;

    static async Task TakePictures()
    {
        var baselines = Directory.CreateDirectory(Path.Combine(ScreenshotTests.Folder, "baselines")).FullName;
        await Run("--background", "300", "--showroom", ScreenshotTests.Folder);
        foreach (var name in PageNames.Showroom) File.Copy(Path.Combine(ScreenshotTests.Folder, name), Path.Combine(baselines, name), true);
    }

    [TestMethod]
    [Timeout(300_000)]
    [DynamicData(nameof(Pictures))]
    public async Task Window_did_not_change(string name)
    {
        await (pictures ??= TakePictures());
        await ScreenshotTests.Compare(Path.Combine(ScreenshotTests.Folder, name));
    }

    [TestMethod]
    [DataRow("Cofob")]
    [DataRow("System")]
    [Timeout(180_000)]
    public void Axe_finds_no_errors_in_the_documentation(string style)
    {
        foreach (var page in (string[])["Start", "Rules", "Foundations", "Button"])
        {
            using var gallery = new Gallery(page, "--docs", "--style", style);
            Assert.AreEqual("", AccessibilityTests.Errors(gallery), page);
        }
    }

    /// <summary>A narrow window has the list of the pages and the theme behind two buttons.</summary>
    [TestMethod]
    public void Narrow_window_has_two_buttons()
    {
        using var gallery = new Gallery("Kbd", "--docs", "--size", "800x600");
        var window = gallery.Window.BoundingRectangle;
        var theme = gallery.Find<Button>("Theme", ControlType.Button).BoundingRectangle;
        Assert.IsTrue(window.Contains(theme), $"{theme} in {window}");
        var page = gallery.Find<AutomationElement>("Kbd", ControlType.Pane).BoundingRectangle;
        Assert.IsGreaterThan(window.Width * 0.95, page.Width);
    }

    /// <summary>The keyboard needs the focus, so this test runs only on a computer that nobody uses.</summary>
    [TestMethod]
    [Timeout(120_000)]
    public void Keyboard_finds_a_component_and_opens_its_code()
    {
        if (Environment.GetEnvironmentVariable("CI") != "true") Assert.Inconclusive("The window would take the focus.");
        using var gallery = new Gallery("Start", "--docs", "--on-screen", "--style", "Cofob");
        gallery.Window.SetForeground();
        Keyboard.TypeSimultaneously(VirtualKeyShort.CONTROL, VirtualKeyShort.KEY_K);
        Until(() => Focused()?.ControlType == ControlType.Edit, "The search has no focus.");
        // "Multi-line text input."
        Keyboard.Type("multi-line");
        Wait.UntilInputIsProcessed();
        Keyboard.Type(VirtualKeyShort.ENTER);
        gallery.Find<AutomationElement>("Textarea", ControlType.Pane);
        for (var press = 0; press < 20 && Focused()?.Properties.Name.ValueOrDefault != "Code"; press++)
        {
            Keyboard.Type(VirtualKeyShort.TAB);
            Wait.UntilInputIsProcessed();
        }
        Assert.AreEqual("Code", Focused()?.Name);
        Keyboard.Type(VirtualKeyShort.SPACE);
        gallery.Find("xaml code");

        AutomationElement? Focused() => gallery.Ask(() => gallery.Window.Automation.FocusedElement());

        static void Until(Func<bool> condition, string error) =>
            Assert.IsTrue(Retry.WhileFalse(condition, TimeSpan.FromSeconds(10), ignoreException: true).Success, error);
    }
}
