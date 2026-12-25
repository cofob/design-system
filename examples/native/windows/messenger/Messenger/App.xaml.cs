using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;
using Windows.Networking.Connectivity;

namespace Cofob.Messenger.UI;

public partial class App : Application
{
    MainWindow? window;

    public App()
    {
        InitializeComponent();
        // The texts of the app are in English.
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
        var store = new Store(clock, new(arguments.Data), () => NetworkInformation.GetInternetConnectionProfile() is not null);
        if (arguments.Theme is { } theme) store.Change(settings => settings with { Theme = theme });
        if (arguments.IsQuiet) store.Change(settings => settings with { Activity = false });
        CfAnimatedStickers.IsEnabled = store.Settings.AnimatedStickers;
        CfAnimatedStickers.IsEnabledChanged += (_, _) =>
        {
            if (store.Settings.AnimatedStickers != CfAnimatedStickers.IsEnabled) store.Change(settings => settings with { AnimatedStickers = CfAnimatedStickers.IsEnabled });
        };

        var simulation = new Simulation(store, clock);
        window = new(store, simulation, arguments.Chat);
        CfTheme.Current.Register(window);
        var scale = window.Scale;
        var (width, height) = arguments.Size ?? (1280, 800);
        window.AppWindow.Resize(new((int)(width * scale), (int)(height * scale)));
        Notifications.Register(chat => queue.TryEnqueue(() =>
        {
            window.OpenChat(chat);
            window.Activate();
        }));
        instance.Activated += (_, _) => queue.TryEnqueue(window.Activate);
        window.Activate();
        simulation.Start();
        if (arguments.Picture is { } picture)
        {
            await WindowPicture.Save(window, picture, width, height);
            window.Close();
        }
    }
}
