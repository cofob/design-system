using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class VoiceRecorderPage : GalleryPage
{
    public VoiceRecorderPage()
    {
        InitializeComponent();
        timer.Tick += (_, _) => AddLevel(Random.Shared.NextDouble());
        Unloaded += (_, _) => timer.Stop();
        if (!App.IsSavingPictures) return;
        Show(Record, Recorder, true);
        Show(Aufnehmen, Translated, true);
        for (var index = 0; index < 75; index++) AddLevel(Math.Abs(Math.Sin(index * 0.7)) * (0.4 + index % 5 * 0.15));
    }

    readonly DispatcherTimer timer = new() { Interval = TimeSpan.FromSeconds(0.1) };

    static void Show(UIElement button, CfVoiceRecorder recorder, bool isRecording)
    {
        button.Visibility = isRecording ? Visibility.Collapsed : Visibility.Visible;
        recorder.Visibility = isRecording ? Visibility.Visible : Visibility.Collapsed;
        if (isRecording) recorder.StartBringIntoView();
    }

    // The gallery does not use the microphone.
    void AddLevel(double level)
    {
        Recorder.Levels = (Recorder.Levels ?? Array.Empty<double>()).Append(level).ToArray();
        Recorder.Duration = TimeSpan.FromSeconds(0.1) * Recorder.Levels.Count;
        Recorder.Status = CfVoiceRecorderStatus.Recording;
    }

    void StartRecording(object sender, RoutedEventArgs args)
    {
        (Recorder.Levels, Recorder.Duration, Recorder.Status) = (null, TimeSpan.Zero, CfVoiceRecorderStatus.Waiting);
        Show(Record, Recorder, true);
        timer.Start();
    }

    void StopRecording(object? sender, EventArgs args)
    {
        timer.Stop();
        Show(Record, Recorder, false);
        Record.Focus(FocusState.Programmatic);
    }

    void ShowTranslated(object sender, RoutedEventArgs args) => Show(Aufnehmen, Translated, true);

    void HideTranslated(object? sender, EventArgs args)
    {
        Show(Aufnehmen, Translated, false);
        Aufnehmen.Focus(FocusState.Programmatic);
    }
}
