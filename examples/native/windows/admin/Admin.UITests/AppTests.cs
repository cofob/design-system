using Axe.Windows.Automation;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.Core.Input;
using FlaUI.Core.WindowsAPI;

namespace Cofob.Admin.UITests;

/// <summary>The tests open windows and use the keyboard, so they run only on a computer that nobody uses, with CI=true.</summary>
[TestClass]
public class AppTests
{
    [AssemblyInitialize]
    public static void CheckComputer(TestContext _)
    {
        if (Environment.GetEnvironmentVariable("CI") != "true") Assert.Inconclusive("The windows would take the focus. Set CI=true on a computer that nobody uses.");
    }

    /// <summary>Opens the services, searches for one, and goes back, only with the keyboard.</summary>
    [TestMethod]
    [Timeout(120_000)]
    public void Keyboard_finds_a_service()
    {
        using var app = new AdminApp();
        app.Window.SetForeground();
        WaitForPage("Overview");

        Keyboard.TypeSimultaneously(VirtualKeyShort.CONTROL, VirtualKeyShort.KEY_2);
        WaitForPage("Services");
        app.Find("catalog", ControlType.Hyperlink);
        Keyboard.TypeSimultaneously(VirtualKeyShort.CONTROL, VirtualKeyShort.KEY_F);
        AdminApp.Until(() => app.Focused.ControlType == ControlType.Edit && app.Focused.Name == "Search", "The search has no focus.");
        Keyboard.Type("scheduler");
        app.Find("scheduler", ControlType.Hyperlink);
        AdminApp.Until(() => app.Window.FindFirstDescendant(find => find.ByName("catalog")) is null, "The search does not filter the services.");

        Keyboard.TypeSimultaneously(VirtualKeyShort.ALT, VirtualKeyShort.LEFT);
        WaitForPage("Overview");

        void WaitForPage(string title) => AdminApp.Until(() => app.Window.Title == $"{title} · Berth", $"The page {title} did not open.");
    }

    [TestMethod]
    [Timeout(180_000)]
    [DataRow("Cofob")]
    [DataRow("System")]
    public void Axe_finds_no_errors(string style)
    {
        using var app = new AdminApp("--style", style, "--page", "/services");
        app.Find("catalog", ControlType.Hyperlink);
        Scan("services");
        app.Find("Members", ControlType.ListItem).Patterns.SelectionItem.Pattern.Select();
        AdminApp.Until(() => app.Window.Title == "Members · Berth", "The members did not open.");
        Scan("members");

        void Scan(string place)
        {
            ElementTree.Check(app.Window);
            app.WaitUntilStill();
            var config = Config.Builder.ForProcessId(app.ProcessId).WithOutputFileFormat(OutputFileFormat.None).Build();
            var errors = ScannerFactory.CreateScanner(config).Scan(null).WindowScanOutputs.SelectMany(window => window.Errors)
                .Select(error => $"{error.Rule.ID}: {error.Element.Properties.GetValueOrDefault("ClassName")} {error.Element.Properties.GetValueOrDefault("Name")}");
            Assert.AreEqual("", string.Join('\n', errors), place);
        }
    }
}
