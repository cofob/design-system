using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery;

/// <summary>
/// Arguments: --page Button, --style System, --color Dark, --density Comfortable.
/// --background 60 shows the window without the focus and outside the screen, and closes it after 60 seconds.
/// With --on-screen it stays on the screen, because a window outside the screen does not scroll.
/// --size 1024x768 sets the size of this window.
/// --shots folder saves pictures of all pages, or of the pages from --page Button,Switch, and closes.
/// </summary>
public partial class App : Application
{
    MainWindow? window;

    public App()
    {
        InitializeComponent();
        // The texts of the examples are in English.
        CultureInfo.CurrentUICulture = CultureInfo.GetCultureInfo("en-US");
        ElementSoundPlayer.State = ElementSoundPlayerState.Off;
    }

    public static bool IsSavingPictures { get; private set; }

    public CfTheme DesignTheme => Resources.MergedDictionaries.OfType<CfTheme>().Single();

    protected override async void OnLaunched(LaunchActivatedEventArgs args)
    {
        var arguments = Environment.GetCommandLineArgs();
        string? Read(string name) =>
            Array.IndexOf(arguments, name) is var index and >= 0 && index + 1 < arguments.Length ? arguments[index + 1] : null;
        DesignTheme.Style = Enum.Parse<CfStyle>(Read("--style") ?? nameof(CfStyle.Cofob));
        DesignTheme.ColorMode = Enum.Parse<CfColorMode>(Read("--color") ?? nameof(CfColorMode.System));
        DesignTheme.Density = Enum.Parse<CfDensity>(Read("--density") ?? nameof(CfDensity.Compact));

        var shots = Read("--shots");
        IsSavingPictures = shots is not null;
        window = new MainWindow(DesignTheme, Read("--page")?.Split(',')[0] ?? "Button");
        var seconds = Read("--background");
        if (shots is null && seconds is null)
        {
            window.Activate();
            return;
        }
        var size = (Read("--size") ?? "1400x1000").Split('x').Select(int.Parse).ToArray();
        window.ShowInBackground(size[0], size[1], arguments.Contains("--on-screen"));
        CfClipboard.Write = _ => { };
        if (shots is null)
        {
            await Task.Delay(TimeSpan.FromSeconds(int.Parse(seconds!)));
            Exit();
            return;
        }
        // An example that opens a dialog has no caller that gets its error.
        UnhandledException += (_, error) => File.WriteAllText(Path.Combine(shots, "error.txt"), $"{error.Exception}");
        try
        {
            await Shots.Save(window, DesignTheme, shots, Read("--page"));
        }
        catch (Exception exception)
        {
            File.WriteAllText(Path.Combine(shots, "error.txt"), exception.ToString());
            Environment.ExitCode = 1;
        }
        Exit();
    }
}
