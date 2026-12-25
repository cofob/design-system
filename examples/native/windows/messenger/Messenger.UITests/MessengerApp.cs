using System.Diagnostics;
using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
using FlaUI.Core.Tools;
using FlaUI.UIA3;

[assembly: DoNotParallelize]

namespace Cofob.Messenger.UITests;

/// <summary>The app with a new folder for its data and a fixed time. The other people are quiet.</summary>
sealed class MessengerApp : IDisposable
{
    static readonly TimeSpan limit = TimeSpan.FromSeconds(20);

    static readonly string executable = Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "../../../../Messenger/bin", Configuration,
        "net11.0-windows10.0.26100.0/win-x64/Messenger.exe"));

    static string Configuration => new DirectoryInfo(AppContext.BaseDirectory).Parent!.Name;

    readonly UIA3Automation automation = new() { ConnectionTimeout = limit, TransactionTimeout = limit };
    readonly string data = Directory.CreateTempSubdirectory("messenger").FullName;
    readonly Process process;

    public MessengerApp(params string[] arguments)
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
        foreach (var argument in (string[])["--data", data, "--quiet", "--time", "2026-05-14T12:00", .. arguments]) info.ArgumentList.Add(argument);
        return Process.Start(info)!;
    }

    /// <summary>Starts the app only for a picture of its window.</summary>
    public static async Task SavePicture(string path, params string[] arguments)
    {
        var folder = Directory.CreateTempSubdirectory("messenger").FullName;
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

    /// <summary>The row of a list whose name starts with a text.</summary>
    public AutomationElement FindRow(string start) => Until(
        () => Window.FindAllDescendants(find => find.ByControlType(ControlType.ListItem)).FirstOrDefault(row => row.Properties.Name.ValueOrDefault?.StartsWith(start) == true),
        $"No row: {start}");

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
