using System.Collections.ObjectModel;
using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class LogPage : GalleryPage
{
    public LogPage() => InitializeComponent();

    public static CfLogLine[] Server { get; } =
    [
        new("Listening on port 8080", At("08:41:07"), "info"),
        new("Connected to the database", At("08:41:09"), "debug"),
        new("The queue has 1200 jobs", At("08:42:30"), "warn"),
        new("Could not send the email to anna@example.com", At("08:42:31"), "error"),
    ];

    ObservableCollection<CfLogLine> Copied { get; } = [.. Enumerable.Range(1, 12).Select(File)];

    CfLogLine[] Output { get; } =
    [
        new("> npm run build", Tone: CfLogTone.Muted),
        new("Built 214 files in 3 s"),
        new("The image cover.png is larger than 1 MB", Tone: CfLogTone.Warning),
        new("> npm run deploy", Tone: CfLogTone.Muted),
        new("The token has expired", Tone: CfLogTone.Danger),
    ];

    CfLogLine[] Persian { get; } = [new("سرور شروع به کار کرد", At("08:41:07"))];

    static DateTimeOffset At(string time) => DateTimeOffset.Parse($"2026-07-14T{time}Z", CultureInfo.InvariantCulture);

    static CfLogLine File(int number) => new($"Copied file {number}");

    void Copy(object sender, RoutedEventArgs args) => Copied.Add(File(Copied.Count + 1));
}
