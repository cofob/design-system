using System.Diagnostics;
using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.Core.Tools;
using FlaUI.UIA3;

[assembly: DoNotParallelize]

namespace Cofob.Admin.UITests;

/// <summary>The app with a new folder for its data and a fixed time.</summary>
sealed class AdminApp : IDisposable
{
    static readonly TimeSpan limit = TimeSpan.FromSeconds(20);

    static readonly string executable = Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "../../../../Admin/bin", Configuration,
        "net11.0-windows10.0.26100.0/win-x64/Admin.exe"));

    static string Configuration => new DirectoryInfo(AppContext.BaseDirectory).Parent!.Name;

    readonly UIA3Automation automation = new() { ConnectionTimeout = limit, TransactionTimeout = limit };
    readonly string data = Directory.CreateTempSubdirectory("admin").FullName;
    readonly Process process;

    public AdminApp(params string[] arguments)
    {
        process = Start(data, arguments);
        try
        {
            Window = Retry.WhileNull(() => automation.GetDesktop().FindFirstChild(find => find.ByProcessId(process.Id))?.AsWindow(), limit, ignoreException: true).Result
                ?? throw new TimeoutException("The app did not open.");
        }
        catch
        {
            Dispose();
            throw;
        }
    }

    public Window Window { get; }

    public int ProcessId => process.Id;

    static Process Start(string data, string[] arguments)
    {
        var info = new ProcessStartInfo(executable) { UseShellExecute = false };
        // A missing file must fail the test and not open a dialog.
        info.Environment["DOTNET_DISABLE_GUI_ERRORS"] = "1";
        foreach (var argument in (string[])["--data", data, "--time", "2026-05-14T12:00", .. arguments]) info.ArgumentList.Add(argument);
        return Process.Start(info)!;
    }

    /// <summary>Starts the app only for a picture of its window.</summary>
    public static async Task SavePicture(string path, params string[] arguments)
    {
        var folder = Directory.CreateTempSubdirectory("admin").FullName;
        using var time = new CancellationTokenSource(TimeSpan.FromMinutes(1));
        using var app = Start(folder, ["--picture", path, .. arguments]);
        try
        {
            await app.WaitForExitAsync(time.Token);
        }
        finally
        {
            if (!app.HasExited) app.Kill();
        }
        Assert.AreEqual(0, app.ExitCode);
    }

    public AutomationElement Find(string name, ControlType type) => Until(
        () => Window.FindFirstDescendant(find => find.ByName(name).And(find.ByControlType(type))), $"Not found: {type} {name}");

    public AutomationElement Focused => automation.FocusedElement();

    public static T Until<T>(Func<T?> read, string error) where T : class
    {
        var result = Retry.WhileNull(read, limit, ignoreException: true);
        return result.Result ?? throw Error(error, result.LastException);
    }

    public static void Until(Func<bool> condition, string error)
    {
        var result = Retry.WhileFalse(condition, limit, ignoreException: true);
        if (!result.Success) throw Error(error, result.LastException);
    }

    static TimeoutException Error(string error, Exception? last) => new(last is null ? error : $"{error} The last error: {last.Message}", last);

    /// <summary>Waits until the window has the same elements for a moment.</summary>
    public void WaitUntilStill()
    {
        var before = "";
        Retry.WhileFalse(
            () =>
            {
                var now = string.Join(' ', Window.FindAllDescendants().Select(element => string.Join('.', element.Properties.RuntimeId.ValueOrDefault ?? [])));
                (var isStill, before) = (now == before, now);
                return isStill;
            },
            TimeSpan.FromSeconds(8), TimeSpan.FromMilliseconds(100), ignoreException: true);
    }

    public void Dispose()
    {
        process.Kill();
        process.WaitForExit();
        process.Dispose();
        automation.Dispose();
        Directory.Delete(data, true);
    }
}
