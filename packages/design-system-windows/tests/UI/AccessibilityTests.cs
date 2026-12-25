using Axe.Windows.Automation;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.Core.Tools;

namespace Cofob.DesignSystem.UITests;

[TestClass]
public class AccessibilityTests
{
    [TestMethod]
    [DataRow("Button", "Cofob")]
    [DataRow("Button", "System")]
    [DataRow("TextField", "Cofob")]
    [DataRow("TextField", "System")]
    [DataRow("Switch", "Cofob")]
    [DataRow("Switch", "System")]
    public void Axe_finds_no_errors(string page, string style)
    {
        using var gallery = new Gallery(page, "--style", style);
        var config = Config.Builder.ForProcessId(gallery.ProcessId).WithOutputFileFormat(OutputFileFormat.None).Build();
        var errors = ScannerFactory.CreateScanner(config).Scan(null).WindowScanOutputs
            .SelectMany(window => window.Errors)
            .Select(error => $"{error.Rule.ID}: {error.Element.Properties.GetValueOrDefault("Name")}");
        Assert.AreEqual("", string.Join("\n", errors));
    }

    [TestMethod]
    [DataRow("Cofob")]
    [DataRow("System")]
    public void Buttons_have_a_name_and_a_state(string style)
    {
        using var gallery = new Gallery("Button", "--style", style);
        foreach (var name in (string[])["Save changes", "Preview", "Show details", "Next", "Star"])
        {
            Assert.IsTrue(gallery.Find<Button>(name, ControlType.Button).Patterns.Invoke.IsSupported, name);
        }
        Assert.IsFalse(gallery.Find<Button>("Archive", ControlType.Button).IsEnabled);
        Assert.IsFalse(gallery.Find<Button>("Refresh", ControlType.Button).IsEnabled);
    }

    [TestMethod]
    [DataRow("Cofob")]
    [DataRow("System")]
    public void Fields_have_a_name_and_a_description(string style)
    {
        using var gallery = new Gallery("TextField", "--style", style);
        var website = gallery.Find<TextBox>("Website", ControlType.Edit);
        Assert.AreEqual("example", website.Text);
        Assert.IsFalse(website.Properties.IsDataValidForForm.Value);
        Assert.AreEqual("Enter a full URL.", website.Properties.DescribedBy.Value.Single().Name);
        Assert.IsTrue(gallery.Find<TextBox>("Email", ControlType.Edit).Properties.IsRequiredForForm.Value);

        var code = gallery.Find<TextBox>("Code", ControlType.Edit);
        gallery.Find<Button>("Confirm", ControlType.Button).Patterns.Invoke.Pattern.Invoke();
        gallery.Find("Enter the code from the email.");
        code.Patterns.Value.Pattern.SetValue("1234");
        gallery.Find<Button>("Confirm", ControlType.Button).Patterns.Invoke.Pattern.Invoke();
        Assert.IsTrue(Retry.WhileFalse(
            () => code.Properties.IsDataValidForForm.Value, TimeSpan.FromSeconds(5)).Result);
    }

    [TestMethod]
    [DataRow("Cofob")]
    [DataRow("System")]
    public void Switch_changes_its_state(string style)
    {
        using var gallery = new Gallery("Switch", "--style", style);
        var online = gallery.Find<AutomationElement>("Show online status", ControlType.Button);
        Assert.AreEqual(ToggleState.On, online.Patterns.Toggle.Pattern.ToggleState.Value);
        online.Patterns.Toggle.Pattern.Toggle();
        gallery.Find("Hidden");
        Assert.AreEqual(ToggleState.Off, online.Patterns.Toggle.Pattern.ToggleState.Value);
    }
}
