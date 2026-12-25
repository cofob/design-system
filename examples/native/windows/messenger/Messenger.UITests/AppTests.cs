using Axe.Windows.Automation;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.Core.Input;
using FlaUI.Core.WindowsAPI;

namespace Cofob.Messenger.UITests;

/// <summary>The tests open windows and use the keyboard, so they run only on a computer that nobody uses, with CI=true.</summary>
[TestClass]
public class AppTests
{
    [AssemblyInitialize]
    public static void CheckComputer(TestContext _)
    {
        if (Environment.GetEnvironmentVariable("CI") != "true") Assert.Inconclusive("The windows would take the focus. Set CI=true on a computer that nobody uses.");
    }

    /// <summary>Finds a message, answers it, and changes the answer, only with the keyboard.</summary>
    [TestMethod]
    [Timeout(120_000)]
    public void Keyboard_finds_a_message_and_writes_an_answer()
    {
        using var app = new MessengerApp("--chat", "ada");
        app.Window.SetForeground();
        app.Find("Messages in Ada Reyes", ControlType.List);

        Keyboard.TypeSimultaneously(VirtualKeyShort.CONTROL, VirtualKeyShort.KEY_K);
        MessengerApp.Until(() => app.Focused.ControlType == ControlType.Edit && app.Focused.Name == "Search", "The search has no focus.");
        Keyboard.Type("bridge is new");
        app.FindRow("Leo Marsh · Ridge walk, ");
        Keyboard.Type(VirtualKeyShort.ENTER);
        MessengerApp.Until(() => app.Focused.Name.StartsWith("Leo Marsh · "), "The first result has no focus.");
        Keyboard.Type(VirtualKeyShort.ENTER);
        app.Find("Messages in Ridge walk", ControlType.List);
        MessengerApp.Until(() => app.Focused.Name.Contains("The bridge is new."), "The message has no focus.");

        app.Find("Message", ControlType.Edit).Focus();
        Keyboard.Type("I bring a map.");
        Keyboard.Type(VirtualKeyShort.ENTER);
        app.FindRow("Robin Vale: I bring a map.");
        Keyboard.Type(VirtualKeyShort.UP);
        app.Find("Edit message: I bring a map.", ControlType.Group);
        Keyboard.Type(VirtualKeyShort.END);
        Keyboard.Type(" And tea.");
        Keyboard.Type(VirtualKeyShort.ENTER);
        app.FindRow("Robin Vale: I bring a map. And tea., Edited");

        // Without a search, the list has the chats again.
        Keyboard.TypeSimultaneously(VirtualKeyShort.CONTROL, VirtualKeyShort.KEY_K);
        MessengerApp.Until(() => app.Focused.ControlType == ControlType.Edit && app.Focused.Name == "Search", "The search has no focus.");
        Keyboard.TypeSimultaneously(VirtualKeyShort.CONTROL, VirtualKeyShort.KEY_A);
        Keyboard.Type(VirtualKeyShort.DELETE);
        app.FindRow("Ridge walk, You: I bring a map. And tea.");

        Keyboard.TypeSimultaneously(VirtualKeyShort.ALT, VirtualKeyShort.LEFT);
        app.Find("Messages in Ada Reyes", ControlType.List);
    }

    [TestMethod]
    [Timeout(120_000)]
    public void Small_window_shows_the_list_or_the_chat()
    {
        using var app = new MessengerApp("--size", "480x700");
        var row = app.FindRow("Ada Reyes, ");
        Assert.IsNull(app.Window.FindFirstDescendant(find => find.ByName("Message").And(find.ByControlType(ControlType.Edit))));
        row.Patterns.Invoke.Pattern.Invoke();
        app.Find("Messages in Ada Reyes", ControlType.List);
        app.Find("Information", ControlType.Button).AsButton().Invoke();
        app.Find("Phone", ControlType.Text);
        app.Find("Close drawer", ControlType.Button).AsButton().Invoke();
        MessengerApp.Until(() => app.Window.FindFirstDescendant(find => find.ByName("Back")) is { IsEnabled: true }, "There is no way back.");
        app.Find("Back", ControlType.Button).AsButton().Invoke();
        app.FindRow("Ridge walk, ");
    }

    [TestMethod]
    [Timeout(180_000)]
    [DataRow("Cofob")]
    [DataRow("System")]
    public void Axe_finds_no_errors(string style)
    {
        using var app = new MessengerApp("--style", style, "--chat", "ridge", "--size", "1280x800");
        app.Find("Messages in Ridge walk", ControlType.List);
        Scan("chat");
        app.Find("Settings", ControlType.Button).AsButton().Invoke();
        app.Find("Delete all changes", ControlType.Button);
        Scan("settings");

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
