using System.Diagnostics;
using System.Runtime.InteropServices;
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
        process = Start(["--page", page, "--background", "900", .. arguments]);
        try
        {
            Window = Ask(() => Retry.WhileNull(
                () => automation.GetDesktop().FindFirstChild(find => find.ByProcessId(process.Id))?.AsWindow(),
                TimeSpan.FromSeconds(20)).Result ?? throw new TimeoutException("The gallery did not open."));
            Find(page);
        }
        catch
        {
            Dispose();
            throw;
        }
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
        Find<AutomationElement>(page, FlaUI.Core.Definitions.ControlType.Pane);
    }

    /// <summary>Saves a dump if the gallery does not answer, or if a control does not come.</summary>
    public T Ask<T>(Func<T> question)
    {
        try
        {
            return question();
        }
        catch (Exception error) when (error is COMException or TimeoutException)
        {
            SaveDump();
            throw;
        }
    }

    /// <summary>The stacks of a gallery that does not answer, next to the pictures.</summary>
    void SaveDump()
    {
        var folder = Directory.CreateDirectory(Environment.GetEnvironmentVariable("CF_SHOTS") ?? AppContext.BaseDirectory).FullName;
        var path = Path.Combine(folder, $"gallery-{process.Id}.dmp");
        if (process.HasExited || File.Exists(path)) return;
        using var file = File.Create(path);
        const int withThreadInfo = 0x1000;
        MiniDumpWriteDump(process.Handle, process.Id, file.SafeFileHandle, withThreadInfo, 0, 0, 0);
    }

    [DllImport("dbghelp.dll")]
    static extern bool MiniDumpWriteDump(nint process, int id, SafeHandle file, int type, nint exception, nint user, nint callback);

    /// <summary>Finds a control by its accessible name.</summary>
    public AutomationElement Find(string name) => Ask(() => Retry.WhileNull(
        () => Window.FindFirstDescendant(find => find.ByName(name)), TimeSpan.FromSeconds(10)).Result
        ?? throw new TimeoutException($"Not found: {name}"));

    public T Find<T>(string name, FlaUI.Core.Definitions.ControlType type) where T : AutomationElement => (T)Activator.CreateInstance(
        typeof(T),
        Ask(() => Retry.WhileNull(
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
