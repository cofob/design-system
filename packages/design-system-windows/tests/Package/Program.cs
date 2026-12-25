using Cofob.DesignSystem;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

// An unpackaged application without XAML that has only the NuGet package. It checks the controls and closes.
var thread = new Thread(() =>
{
    WinRT.ComWrappersSupport.InitializeComWrappers();
    Application.Start(_ =>
    {
        SynchronizationContext.SetSynchronizationContext(
            new DispatcherQueueSynchronizationContext(DispatcherQueue.GetForCurrentThread()));
        new App();
    });
});
thread.SetApartmentState(ApartmentState.STA);
thread.Start();
thread.Join();
return App.Failures;

sealed partial class App : CfApplication
{
    public static int Failures { get; private set; } = 1;

    protected override CfTheme CreateTheme() => new() { Density = CfDensity.Comfortable, ColorMode = CfColorMode.Dark };

    protected override async void Start(LaunchActivatedEventArgs args)
    {
        ElementSoundPlayer.State = ElementSoundPlayerState.Off;
        var button = new Button { Content = "Delete", Variant = CfVariant.Danger, StartIcon = "★" };
        var plain = new Button { Content = "Save" };
        var field = new TextBox { Header = "Website", Error = "Enter a full URL." };
        var toggle = new ToggleSwitch { Header = "Daily backup", IsOn = true };
        var markdown = new CfMarkdown { Source = "One\n\n~~~\ntwo\n~~~" };
        // A WebP file with one gray pixel. It needs the library of SkiaSharp.
        CfAnimatedStickers.Load = (_, _) => Task.FromResult(Convert.FromBase64String("UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAdQxCIWsf+BiOh/AAA="));
        var sticker = new CfAnimatedSticker { Source = new("https://example.com/sticker.webp"), Placeholder = new Border() };
        var recording = new CfAsciinemaPlayer { Recording = "{\"version\":2,\"width\":20,\"height\":2}\n[0.1,\"o\",\"Hello\"]" };
        var window = new Window { Content = new StackPanel { Children = { button, plain, field, toggle, markdown, sticker, recording } } };
        Theme.Register(window);
        window.AppWindow.IsShownInSwitchers = false;
        window.AppWindow.MoveAndResize(new(-20000, -20000, 600, 600));
        window.AppWindow.Show(activateWindow: false);
        await Task.Delay(1500);
        for (var wait = 0; recording.Status == CfAsciinemaPlayerStatus.Loading && wait < 200; wait++) await Task.Delay(100);

        var failures = 0;
        Check("The button has the danger color", Color(button.Background) == Color(Resource("CfDangerSolidBrush")));
        Check("The implicit style applies", Color(plain.Background) == Color(Resource("CfAccentBrush")));
        Check("The density applies", Math.Abs(plain.ActualHeight - 40) < 0.6);
        Check("The switch has a size", toggle.ActualWidth > 40 && toggle.ActualHeight >= 20);
        Check("The field shows the error", field.ActualHeight > 70);
        Check("The package contains Manrope", Width(((FontFamily)Resources["CfFontFamily"]).Source) != Width("Segoe UI"));
        Check("The package for Markdown works", markdown.ActualHeight > 60);
        Check("The package for stickers works", sticker.Children is [Image { Source: not null }, ..]);
        Check("The package for recordings works", recording.Status == CfAsciinemaPlayerStatus.Ready);
        Failures = failures;
        Exit();

        void Check(string name, bool passed)
        {
            Console.WriteLine($"{(passed ? "passed" : "failed")} {name}");
            if (!passed) failures++;
        }
    }

    object Resource(string name) => ((ResourceDictionary)Theme.MergedDictionaries[0].ThemeDictionaries["Default"])[name];

    static Windows.UI.Color Color(object brush) => ((SolidColorBrush)brush).Color;

    static double Width(string font)
    {
        var text = new TextBlock { Text = "Save changes", FontSize = 40, FontFamily = new(font) };
        text.Measure(new(1000, 1000));
        return text.DesiredSize.Width;
    }
}
