using System.Collections.Concurrent;
using System.Diagnostics;
using System.Runtime.InteropServices;
using FlaUI.Core;
using FlaUI.Core.AutomationElements;
using FlaUI.Core.Definitions;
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

    /// <summary>The folder of the gallery.</summary>
    public static string Folder => Path.GetDirectoryName(executable)!;

    readonly Process process;
    readonly UIA3Automation automation = new();
    readonly string report = Path.GetTempFileName();

    readonly TimeSpan limit;

    public Gallery(string page, params string[] arguments) : this(page, TimeSpan.FromSeconds(20), arguments)
    {
    }

    /// <summary>Starts the gallery. The limit is the time until the window is there, and until it shows a control.</summary>
    public Gallery(string page, TimeSpan limit, params string[] arguments)
    {
        this.limit = limit;
        automation.ConnectionTimeout = automation.TransactionTimeout = limit;
        process = Start(["--page", page, "--background", "900", "--report", report, .. arguments]);
        try
        {
            Window = Ask(() => Retry.WhileNull(
                () => automation.GetDesktop().FindFirstChild(find => find.ByProcessId(process.Id))?.AsWindow(),
                limit, ignoreException: true).Result ?? throw new TimeoutException("The gallery did not open."));
            Find(page);
        }
        catch (Exception error)
        {
            var reason = Error;
            Dispose();
            if (reason is null) throw;
            throw new InvalidOperationException(reason, error);
        }
    }

    /// <summary>The error that stopped the gallery.</summary>
    public string? Error => File.Exists(report + ".error") ? File.ReadAllText(report + ".error") : null;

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

    /// <summary>Runs the gallery until it closes. The result is its error, or empty.</summary>
    public static async Task<string> RunOnce(TimeSpan limit, params string[] arguments)
    {
        var report = Path.GetTempFileName();
        using var time = new CancellationTokenSource(limit);
        using var gallery = Start([.. arguments, "--report", report]);
        var last = "";
        try
        {
            await gallery.WaitForExitAsync(time.Token);
        }
        catch (OperationCanceledException)
        {
            gallery.Kill();
            last = "The gallery did not finish in time.";
        }
        var error = File.Exists(report + ".error") ? File.ReadAllText(report + ".error") : gallery.HasExited && gallery.ExitCode != 0 ? $"The gallery stopped with the code {gallery.ExitCode}." : last;
        return error.Length > 0 ? $"{File.ReadAllLines(report).LastOrDefault()}: {error}" : "";
    }

    /// <summary>
    /// Runs the gallery for some pages in three processes, because one would need more than 15 minutes for all of them. An
    /// error costs only its page: a new process continues after it. The result has the pages with errors.
    /// </summary>
    /// <param name="pages">The pages in the order of the gallery.</param>
    /// <param name="limit">The time for all pages.</param>
    /// <param name="arguments">The arguments of a process. The number is different for each one.</param>
    public static async Task<Dictionary<string, string>> Run(string[] pages, TimeSpan limit, Func<int, string[]> arguments)
    {
        var count = 0;
        var errors = new ConcurrentDictionary<string, string>();
        using var time = new CancellationTokenSource(limit);
        await Task.WhenAll(pages.Index().GroupBy(page => page.Index % 3, page => page.Item).Select(part => RunPart([.. part])));
        return new(errors);

        async Task RunPart(string[] rest)
        {
            while (rest.Length > 0)
            {
                var report = Path.GetTempFileName();
                using var gallery = Start([.. arguments(Interlocked.Increment(ref count)), "--report", report, "--page", string.Join(',', rest)]);
                try
                {
                    await gallery.WaitForExitAsync(time.Token);
                }
                catch (OperationCanceledException)
                {
                    gallery.Kill();
                    foreach (var page in rest.Except(File.ReadAllLines(report).SkipLast(1))) errors[page] = "The gallery did not finish in time.";
                    return;
                }
                var error = File.Exists(report + ".error") ? File.ReadAllText(report + ".error") : null;
                if (gallery.ExitCode == 0 && error is null) return;
                // Without a page, the gallery did not start.
                var index = Math.Max(0, Array.IndexOf(rest, File.ReadAllLines(report).LastOrDefault()));
                errors[rest[index]] = error ?? $"The gallery stopped with the code {gallery.ExitCode}.";
                rest = rest[(index + 1)..];
            }
        }
    }

    /// <summary>Opens another page.</summary>
    public void Open(string page)
    {
        Find<AutomationElement>(page, ControlType.ListItem).Patterns.SelectionItem.Pattern.Select();
        Find<AutomationElement>(page, ControlType.Pane);
    }

    /// <summary>
    /// Waits until the window has the same elements for a moment. A list such as CfChatThread creates and removes rows while it
    /// goes to its place, and a scan then reads rows that are gone.
    /// </summary>
    public void WaitUntilStill()
    {
        var before = "";
        var request = new CacheRequest { AutomationElementMode = AutomationElementMode.None, TreeScope = TreeScope.Element };
        request.Add(automation.PropertyLibrary.Element.RuntimeId);
        Retry.WhileFalse(
            () =>
            {
                using var active = request.Activate();
                var now = string.Join(' ', Ask(() => Window.FindAllDescendants()).Select(element => string.Join('.', element.Properties.RuntimeId.Value)));
                (var isStill, before) = (now == before, now);
                return isStill;
            },
            TimeSpan.FromSeconds(8), TimeSpan.FromMilliseconds(100));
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
        () => Window.FindFirstDescendant(find => find.ByName(name)), limit).Result
        ?? throw new TimeoutException($"Not found: {name}"));

    public T Find<T>(string name, ControlType type) where T : AutomationElement => (T)Activator.CreateInstance(
        typeof(T),
        Ask(() => Retry.WhileNull(
            () => Window.FindFirstDescendant(find => find.ByName(name).And(find.ByControlType(type))),
            limit).Result ?? throw new TimeoutException($"Not found: {name}")).FrameworkAutomationElement)!;

    public void Dispose()
    {
        process.Kill();
        process.WaitForExit();
        process.Dispose();
        automation.Dispose();
        File.Delete(report);
        File.Delete(report + ".error");
    }
}
