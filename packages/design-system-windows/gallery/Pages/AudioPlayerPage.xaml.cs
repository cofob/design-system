namespace Cofob.Gallery.Pages;

public sealed partial class AudioPlayerPage : GalleryPage
{
    public AudioPlayerPage() => InitializeComponent();

    IReadOnlyList<double> Levels { get; } =
        new[] { 0.1, 0.4, 0.7, 0.5, 0.9, 0.6, 0.3, 0.5, 0.8, 1, 0.7, 0.4, 0.2, 0.5, 0.6, 0.3, 0.1, 0.4, 0.6, 0.2 };

    void ShowPlayback(object? sender, EventArgs args)
    {
        if (Events.IsPlaying) Status.Text = "Playing";
    }

    void ShowEnd(object? sender, EventArgs args) => Status.Text = "Finished";
}
