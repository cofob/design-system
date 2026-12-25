using System.Diagnostics;
using Axe.Windows.Automation;
using Axe.Windows.Automation.Data;
using Cofob.Gallery;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.Core.Tools;

namespace Cofob.DesignSystem.UITests;

[TestClass]
public class AccessibilityTests
{
    static readonly Dictionary<string, Gallery> galleries = [];

    [ClassCleanup]
    public static void CloseGalleries()
    {
        foreach (var gallery in galleries.Values) gallery.Dispose();
    }

    public static IEnumerable<object[]> Pages =>
        from style in (string[])["Cofob", "System"] from page in PageNames.All select new object[] { page.Name, style };

    [TestMethod]
    [DynamicData(nameof(Pages))]
    public void Axe_finds_no_errors(string page, string style)
    {
        if (!galleries.TryGetValue(style, out var gallery)) galleries[style] = gallery = new(page, "--style", style);
        string errors;
        try
        {
            gallery.Open(page);
            errors = Errors(gallery, page);
        }
        catch (Exception error)
        {
            // The next page gets a new gallery.
            galleries.Remove(style);
            var reason = gallery.Error;
            gallery.Dispose();
            if (reason is null) throw;
            throw new InvalidOperationException(reason, error);
        }
        Assert.AreEqual("", errors);
    }

    /// <summary>The errors of Axe in the open page.</summary>
    internal static string Errors(Gallery gallery, string page = "")
    {
        ElementTree.Check(page.Length > 0 ? gallery.Find<AutomationElement>(page, ControlType.Pane) : gallery.Window);
        gallery.WaitUntilStill();
        return string.Join("\n", Scan(gallery).WindowScanOutputs
            .SelectMany(window => window.Errors)
            // XAML gives no rectangle for this link in a text. Axe has a rule of its own for this defect of the framework. The
            // links on the other pages have a rectangle.
            .Where(error => page != "TerminalCodeBlock" || $"{error.Rule.ID}" != "BoundingRectangleNotNullTextBlockXAML")
            .Select(error => $"{error.Rule.ID}: {error.Element.Properties.GetValueOrDefault("ClassName")} {error.Element.Properties.GetValueOrDefault("Name")}"));
    }

    static ScanOutput Scan(Gallery gallery)
    {
        var config = Config.Builder.ForProcessId(gallery.ProcessId).WithOutputFileFormat(OutputFileFormat.None).Build();
        // For a moment, the desktop can have no element for the window. The scanner then has nothing to scan.
        return Retry.WhileNull(() =>
        {
            try
            {
                return ScannerFactory.CreateScanner(config).Scan(null);
            }
            catch (ArgumentException)
            {
                return null;
            }
        }, TimeSpan.FromSeconds(5)).Result ?? throw new TimeoutException("Axe found no window.");
    }

    [TestMethod]
    public void Small_window_shows_the_full_width_of_a_page()
    {
        using var gallery = new Gallery("Navbar", "--style", "Cofob", "--size", "1024x768");
        var page = gallery.Find<AutomationElement>("Navbar", ControlType.Pane).BoundingRectangle;
        foreach (var name in (string[])["Blog", "About", "Albums"])
        {
            var link = gallery.Find<AutomationElement>(name, ControlType.Hyperlink).BoundingRectangle;
            Assert.IsTrue(page.Contains(link) && link.Width > 20, $"{name}: {link}");
        }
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

    /// <summary>Only a window on the screen scrolls, so this test needs a computer that nobody uses.</summary>
    [TestMethod]
    public void Long_tab_nav_goes_to_the_current_link()
    {
        if (Environment.GetEnvironmentVariable("CI") != "true") Assert.Inconclusive("The window would be on the screen.");
        using var gallery = new Gallery("TabNav", "--on-screen");
        var bar = gallery.Find("Account");
        Assert.IsTrue(gallery.Ask(() => Retry.WhileFalse(
            () => bar.FindFirstDescendant(find => find.ByName("Exports")) is { } link && link.BoundingRectangle.Right <= bar.BoundingRectangle.Right
                && !link.IsOffscreen,
            TimeSpan.FromSeconds(10)).Success));
    }

    /// <summary>The scrolling to the current link had an endless loop on a computer with little free time.</summary>
    [TestMethod]
    [Timeout(300_000)]
    public void Busy_gallery_answers()
    {
        var own = Process.GetCurrentProcess();
        var affinity = own.ProcessorAffinity;
        var stop = false;
        try
        {
            // The gallery gets the same processor, which is the last one, because the system uses the first one most. The
            // priority stays normal: with a low one, the other tests on the runner left the gallery 0.3 seconds of 16.
            own.ProcessorAffinity = (nint)1 << (nint.Size * 8 - 1 - (int)nint.LeadingZeroCount(affinity));
            for (var thread = 0; thread < 4; thread++) new Thread(() => { while (!Volatile.Read(ref stop)) { } }) { IsBackground = true }.Start();
            for (var run = 0; run < 3; run++)
            {
                using var gallery = new Gallery("TabNav", TimeSpan.FromSeconds(60));
                gallery.Find("Account");
            }
        }
        finally
        {
            Volatile.Write(ref stop, true);
            own.ProcessorAffinity = affinity;
        }
    }
}
