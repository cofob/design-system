using System.Diagnostics;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Tools;
using FlaUI.UIA3;

[assembly: DoNotParallelize]

namespace Cofob.DesignSystem.UITests;

/// <summary>The gallery in a window that does not take the focus. The tests use no mouse and no keyboard.</summary>
sealed class Gallery : IDisposable
{
    static readonly string executable = Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "../../../../../gallery/bin", Configuration,
        "net11.0-windows10.0.26100.0/win-x64/Gallery.exe"));

    readonly Process process;
    readonly UIA3Automation automation = new();

    public Gallery(string page, params string[] arguments)
    {
        process = Start(["--page", page, "--background", "300", .. arguments]);
        Window = Retry.WhileNull(
            () => automation.GetDesktop().FindFirstChild(find => find.ByProcessId(process.Id))?.AsWindow(),
            TimeSpan.FromSeconds(20)).Result ?? throw new TimeoutException("The gallery did not open.");
        Find(page);
    }

    public int ProcessId => process.Id;

    public Window Window { get; }

    static string Configuration =>
        AppContext.BaseDirectory.Contains($"{Path.DirectorySeparatorChar}Release{Path.DirectorySeparatorChar}") ? "Release" : "Debug";

    public static Process Start(params string[] arguments)
    {
        var info = new ProcessStartInfo(executable) { UseShellExecute = false };
        // A missing file must fail the test and not open a dialog.
        info.Environment["DOTNET_DISABLE_GUI_ERRORS"] = "1";
        foreach (var argument in arguments) info.ArgumentList.Add(argument);
        return Process.Start(info)!;
    }

    /// <summary>Opens another page.</summary>
    public void Open(string page)
    {
        Find<AutomationElement>(page, FlaUI.Core.Definitions.ControlType.ListItem).Patterns.SelectionItem.Pattern.Select();
        Retry.WhileNull(
            () => Window.FindFirstDescendant(find => find.ByName(page).And(find.ByControlType(FlaUI.Core.Definitions.ControlType.Custom))),
            TimeSpan.FromSeconds(10));
    }

    /// <summary>Finds a control by its accessible name.</summary>
    public AutomationElement Find(string name) => Retry.WhileNull(
        () => Window.FindFirstDescendant(find => find.ByName(name)), TimeSpan.FromSeconds(10)).Result
        ?? throw new TimeoutException($"Not found: {name}");

    public T Find<T>(string name, FlaUI.Core.Definitions.ControlType type) where T : AutomationElement => (T)Activator.CreateInstance(
        typeof(T),
        (Retry.WhileNull(
            () => Window.FindFirstDescendant(find => find.ByName(name).And(find.ByControlType(type))),
            TimeSpan.FromSeconds(10)).Result ?? throw new TimeoutException($"Not found: {name}")).FrameworkAutomationElement)!;

    public void Dispose()
    {
        process.Kill();
        process.WaitForExit();
        process.Dispose();
        automation.Dispose();
    }
}
