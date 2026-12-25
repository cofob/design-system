using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

[assembly: DoNotParallelize]

namespace Cofob.DesignSystem.Tests;

/// <summary>An application without XAML, and one window that never takes the focus.</summary>
[TestClass]
public static partial class Ui
{
    static readonly TaskCompletionSource<App> started = new();
    static TaskCompletionSource? current;

    [AssemblyInitialize]
    public static async Task StartApplication(TestContext _)
    {
        var thread = new Thread(() =>
        {
            try
            {
                WinRT.ComWrappersSupport.InitializeComWrappers();
                Application.Start(_ =>
                {
                    SynchronizationContext.SetSynchronizationContext(
                        new DispatcherQueueSynchronizationContext(DispatcherQueue.GetForCurrentThread()));
                    new App();
                });
            }
            catch (Exception exception)
            {
                started.TrySetException(exception);
            }
        }) { IsBackground = true };
        thread.SetApartmentState(ApartmentState.STA);
        thread.Start();
        await started.Task.WaitAsync(TimeSpan.FromSeconds(30));
    }

    /// <summary>Runs a test on the thread of the window with the default theme and an empty window.</summary>
    public static async Task Run(Func<App, Task> test, CfStyle style = CfStyle.Cofob, [System.Runtime.CompilerServices.CallerMemberName] string name = "")
    {
        var app = await started.Task;
        var done = current = new();
        // An error in WinUI itself ends the process, and then this file has the name of the test.
        Log($"{name} {style}");
        app.Window.DispatcherQueue.TryEnqueue(async () =>
        {
            try
            {
                app.Theme.Style = style;
                app.Theme.Density = CfDensity.Compact;
                app.Theme.ColorMode = CfColorMode.Light;
                // An element of the test must not have the focus: its list would keep the row, and its page would scroll to it.
                app.Focus.Focus(FocusState.Programmatic);
                app.Root.Children.Clear();
                await test(app);
                done.TrySetResult();
            }
            catch (Exception exception)
            {
                done.TrySetException(exception);
            }
        });
        await done.Task.WaitAsync(TimeSpan.FromSeconds(30));
    }

    static void Log(string text)
    {
        if (Environment.GetEnvironmentVariable("CF_SHOTS") is not { Length: > 0 } folder) return;
        Directory.CreateDirectory(folder);
        File.AppendAllText(Path.Combine(folder, "unit-tests.txt"), $"{DateTime.UtcNow:HH:mm:ss.fff} {text}\n");
    }

    /// <summary>Adds the control to the window and waits for the layout.</summary>
    public static async Task<T> Show<T>(this App app, T element) where T : FrameworkElement
    {
        // On a busy computer the control can load later than the time of Settle.
        TaskCompletionSource loaded = new();
        element.Loaded += (_, _) => loaded.TrySetResult();
        app.Root.Children.Add(element);
        await loaded.Task.WaitAsync(TimeSpan.FromSeconds(10));
        await Settle();
        return element;
    }

    /// <summary>Clicks a button without the mouse.</summary>
    public static void Click(Microsoft.UI.Xaml.Controls.Primitives.ButtonBase button) =>
        ((Microsoft.UI.Xaml.Automation.Provider.IInvokeProvider)Microsoft.UI.Xaml.Automation.Peers.FrameworkElementAutomationPeer
            .CreatePeerForElement(button).GetPattern(Microsoft.UI.Xaml.Automation.Peers.PatternInterface.Invoke)).Invoke();

    public static Task Settle() => Task.Delay(150);

    /// <summary>Waits for a condition. A busy computer can need much longer than another one.</summary>
    public static async Task Until(Func<bool> condition, [System.Runtime.CompilerServices.CallerArgumentExpression(nameof(condition))] string text = "")
    {
        for (var time = System.Diagnostics.Stopwatch.StartNew(); !condition(); await Task.Delay(20))
        {
            if (time.Elapsed > TimeSpan.FromSeconds(8)) Assert.Fail($"This did not happen: {text}");
        }
    }

    public static IEnumerable<DependencyObject> Descendants(this DependencyObject root)
    {
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            var child = VisualTreeHelper.GetChild(root, index);
            yield return child;
            foreach (var next in child.Descendants()) yield return next;
        }
    }

    public static T Part<T>(this DependencyObject root, string name) where T : FrameworkElement =>
        root.Descendants().OfType<T>().First(element => element.Name == name);

    public static Windows.UI.Color Color(this Brush brush) => ((SolidColorBrush)brush).Color;

    public sealed partial class App : CfApplication
    {
        public Window Window { get; private set; } = null!;

        public StackPanel Root { get; } = new() { HorizontalAlignment = HorizontalAlignment.Left };

        /// <summary>Has the focus while no control of a test needs it.</summary>
        public ContentControl Focus { get; } = new() { Width = 1, Height = 1, Opacity = 0, IsTabStop = true, UseSystemFocusVisuals = false };

        protected override void Start(LaunchActivatedEventArgs args)
        {
            ElementSoundPlayer.State = ElementSoundPlayerState.Off;
            UnhandledException += (_, error) =>
            {
                // An event or the layout has no caller that gets the error, so the test that runs fails, and the next one starts.
                error.Handled = true;
                Log($"Unhandled: {error.Exception}");
                started.TrySetException(error.Exception);
                current?.TrySetException(error.Exception);
            };
            Window = new() { Content = new Grid { Children = { Focus, Root } } };
            Theme.Register(Window);
            Window.AppWindow.IsShownInSwitchers = false;
            Window.AppWindow.MoveAndResize(new(-20000, -20000, 1000, 900));
            Window.AppWindow.Show(activateWindow: false);
            started.TrySetResult(this);
        }

        /// <summary>A color of the tokens for the theme "Light" or "Default".</summary>
        public Windows.UI.Color Token(string name, string theme = "Light") =>
            (Windows.UI.Color)((ResourceDictionary)Theme.MergedDictionaries[0].ThemeDictionaries[theme])[$"Cf{name}Color"];

        /// <summary>The color of a brush in the light theme.</summary>
        public Windows.UI.Color Brush(string name) =>
            ((Brush)((ResourceDictionary)Theme.MergedDictionaries[0].ThemeDictionaries["Light"])[name]).Color();

        public double Number(string name) => (double)Resources[name];
    }
}
