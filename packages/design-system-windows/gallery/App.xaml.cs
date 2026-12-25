using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery;

/// <summary>
/// Arguments: --page Button, --style System, --color Dark, --density Comfortable.
/// --background 60 shows the window without the focus and outside the screen, and closes it after 60 seconds.
/// With --on-screen it stays on the screen, because a window outside the screen does not scroll.
/// --size 1024x768 sets the size of this window.
/// --colors file compares the colors after a change of the mode, writes the differences, and closes.
/// --shots folder saves pictures of all pages, or of the pages from --page Button,Switch, and closes.
/// The gallery shows only the examples with these arguments. --docs shows the documentation around them.
/// --documentation file writes what the pages of the documentation show, and closes.
/// --showroom folder saves pictures of the whole window, and closes.
/// --report file gets the names of the pages. The file with the end .error gets an error that nothing catches.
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

    /// <summary>The tests have no time for the delays of the examples.</summary>
    public static bool IsForPerson { get; private set; }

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
        var colors = Read("--colors");
        var documentation = Read("--documentation");
        var showroom = Read("--showroom");
        IsSavingPictures = shots is not null || colors is not null || documentation is not null || showroom is not null;
        Report.Path = Read("--report") ?? (shots is null ? null : Path.Combine(shots, "report.txt"));
        // An example that opens a dialog has no caller that gets its error.
        if (Report.Path is not null) UnhandledException += (_, error) => Report.Error(error.Exception);
        var seconds = Read("--background");
        IsForPerson = !IsSavingPictures && seconds is null;
        var page = Read("--page")?.Split(',')[0] ?? (IsForPerson ? LastPage.Read() : null);
        window = new MainWindow(DesignTheme, page, IsForPerson || documentation is not null || showroom is not null || arguments.Contains("--docs"));
        if (IsForPerson)
        {
            window.Opened += LastPage.Write;
            window.Activate();
            return;
        }
        var size = (Read("--size") ?? "1400x1000").Split('x').Select(int.Parse).ToArray();
        window.ShowInBackground(size[0], size[1], arguments.Contains("--on-screen"));
        CfClipboard.Write = _ => { };
        LocalStickers.Use();
        CfMediaControl.CreatePlayer = (_, _) => new SilentPlayer();
        CfFullScreen.ChangesWindow = false;
        CfAsciinemaPlayer.HasPage = false;
        if (!IsSavingPictures)
        {
            await Task.Delay(TimeSpan.FromSeconds(int.Parse(seconds!)));
            Exit();
            return;
        }
        try
        {
            if (documentation is not null) await DocCheck.Save(window, documentation);
            else if (showroom is not null) await Shots.SaveWindow(window, DesignTheme, showroom);
            else if (colors is not null) await ColorCheck.Save(window, DesignTheme, colors, Read("--page"));
            else await Shots.Save(window, DesignTheme, shots!, Read("--page"));
        }
        catch (Exception exception)
        {
            Report.Error(exception);
            Environment.ExitCode = 1;
        }
        Exit();
    }
}
