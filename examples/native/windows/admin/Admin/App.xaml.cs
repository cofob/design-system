using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;

namespace Cofob.Admin.UI;

public partial class App : Application
{
    MainWindow? window;

    public App()
    {
        InitializeComponent();
        // The texts of the app are in English. The person selects another language for numbers and dates.
        CultureInfo.CurrentUICulture = CultureInfo.GetCultureInfo("en-GB");
    }

    protected override async void OnLaunched(LaunchActivatedEventArgs args)
    {
        var arguments = new Arguments(Environment.GetCommandLineArgs());
        // Two windows would save over each other. A second start shows the window of the first one.
        var instance = AppInstance.FindOrRegisterForKey(arguments.Data.ToUpperInvariant());
        if (!instance.IsCurrent)
        {
            await instance.RedirectActivationToAsync(AppInstance.GetCurrent().GetActivatedEventArgs());
            Environment.Exit(0);
            return;
        }

        CfTheme.Current.Style = Enum.Parse<CfStyle>(arguments.Style);
        var queue = DispatcherQueue.GetForCurrentThread();
        var clock = new WindowClock(queue, arguments.Time);
        Format.Offset = clock.Offset;
        var (messages, navigator) = (new WindowMessages(), new Navigator());
        var store = new Store(clock, new(clock, new Server(clock)), new(arguments.Data), navigator, messages);
        if (arguments.Theme is { } theme) store.Change(settings => settings with { Theme = theme });
        window = new(new(store, clock, navigator, messages.Toasts));
        CfTheme.Current.Register(window);
        if (arguments.Page is { } page) navigator.Go(page);
        var scale = window.Scale;
        var (width, height) = arguments.Size ?? (1360, 860);
        window.AppWindow.Resize(new((int)(width * scale), (int)(height * scale)));
        instance.Activated += (_, _) => queue.TryEnqueue(window.Activate);
        window.Activate();
        if (arguments.Picture is { } picture)
        {
            await WindowPicture.Save(window, picture, width, height);
            window.Close();
        }
    }
}
