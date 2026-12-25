using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Windows.Media.Core;
using Windows.Media.Playback;

namespace Cofob.DesignSystem;

/// <summary>
/// Playback that <see cref="CfAudioPlayer"/> and <see cref="CfVideoPlayer"/> control. <see cref="CfMediaPlayer"/> is the one of
/// Windows. The events come on the thread of the window.
/// </summary>
public interface ICfMediaPlayer
{
    /// <summary>A property changed, or the position moved.</summary>
    event EventHandler? Changed;

    /// <summary>The playback reached its end.</summary>
    event EventHandler? Ended;

    /// <summary>It plays, or it loads and then plays.</summary>
    bool IsPlaying { get; }

    /// <summary>The time from the start.</summary>
    TimeSpan Position { get; set; }

    /// <summary>The length. Zero while it is not known.</summary>
    TimeSpan Duration { get; }

    /// <summary>From 0 to 1.</summary>
    double Volume { get; set; }

    /// <summary>There is no sound. The volume stays.</summary>
    bool IsMuted { get; set; }

    /// <summary>Starts again at the end.</summary>
    bool IsLooping { get; set; }

    /// <summary>The file cannot play. <see cref="Play"/> tries again.</summary>
    bool HasFailed { get; }

    /// <summary>The subtitles at this moment.</summary>
    string Subtitles { get; }

    /// <summary>Starts, or continues.</summary>
    void Play();

    /// <summary>Stops at the current position.</summary>
    void Pause();

    /// <summary>Creates an element with the picture of a video. Only the last one shows the picture.</summary>
    FrameworkElement? CreatePicture();
}

/// <summary>Plays a file or an address with the MediaPlayer of Windows. Create it on the thread of the window.</summary>
public sealed partial class CfMediaPlayer : ICfMediaPlayer, IDisposable
{
    readonly DispatcherQueue queue = DispatcherQueue.GetForCurrentThread();
    readonly Uri source;
    readonly Uri? subtitles;
    readonly List<TimedMetadataTrack> tracks = [];
    MediaPlayerElement? picture;
    TimeSpan? start;
    bool isOpen, isDisposed;

    /// <summary>Creates the player. It loads the length and no sound plays.</summary>
    /// <param name="source">An address, a file, or an ms-appx address of a file of the application.</param>
    /// <param name="subtitles">A WebVTT or SRT file.</param>
    public CfMediaPlayer(Uri source, Uri? subtitles = null)
    {
        (this.source, this.subtitles) = (Resolve(source), subtitles is null ? null : Resolve(subtitles));
        Player.PlaybackSession.PlaybackStateChanged += OnState;
        Player.PlaybackSession.PositionChanged += OnSession;
        Player.PlaybackSession.NaturalDurationChanged += OnSession;
        Player.VolumeChanged += OnPlayer;
        Player.IsMutedChanged += OnPlayer;
        Player.MediaOpened += OnOpened;
        Player.MediaEnded += OnEnded;
        Player.MediaFailed += OnFailed;
        Load();
    }

    /// <summary>The player of Windows, for example to set the title in the media controls of Windows.</summary>
    public MediaPlayer Player { get; } = new() { AutoPlay = false };

    /// <inheritdoc/>
    public event EventHandler? Changed;

    /// <inheritdoc/>
    public event EventHandler? Ended;

    /// <inheritdoc/>
    public bool IsPlaying { get; private set; }

    /// <inheritdoc/>
    public TimeSpan Position
    {
        get => start ?? Player.PlaybackSession.Position;
        set
        {
            // The player of Windows forgets a position before it knows the file.
            if (isOpen) Player.PlaybackSession.Position = value;
            else start = value;
            Changed?.Invoke(this, EventArgs.Empty);
        }
    }

    /// <inheritdoc/>
    public TimeSpan Duration => isOpen ? Player.PlaybackSession.NaturalDuration : TimeSpan.Zero;

    /// <inheritdoc/>
    public double Volume { get => Player.Volume; set => Player.Volume = Math.Clamp(value, 0, 1); }

    /// <inheritdoc/>
    public bool IsMuted { get => Player.IsMuted; set => Player.IsMuted = value; }

    /// <inheritdoc/>
    public bool IsLooping { get => Player.IsLoopingEnabled; set => Player.IsLoopingEnabled = value; }

    /// <inheritdoc/>
    public bool HasFailed { get; private set; }

    /// <inheritdoc/>
    public string Subtitles { get; private set; } = "";

    /// <inheritdoc/>
    public void Play()
    {
        if (HasFailed) Load();
        else if (isOpen && Duration > TimeSpan.Zero && Position >= Duration) Position = TimeSpan.Zero;
        IsPlaying = true;
        Player.Play();
        Changed?.Invoke(this, EventArgs.Empty);
    }

    /// <inheritdoc/>
    public void Pause()
    {
        IsPlaying = false;
        Player.Pause();
        Changed?.Invoke(this, EventArgs.Empty);
    }

    /// <inheritdoc/>
    public FrameworkElement CreatePicture()
    {
        // A player has one picture.
        picture?.SetMediaPlayer(null);
        picture = new() { AreTransportControlsEnabled = false, Stretch = Microsoft.UI.Xaml.Media.Stretch.Uniform };
        picture.SetMediaPlayer(Player);
        return picture;
    }

    /// <summary>Stops the playback and frees the file.</summary>
    public void Dispose()
    {
        if (isDisposed) return;
        isDisposed = true;
        IsPlaying = false;
        picture?.SetMediaPlayer(null);
        Player.PlaybackSession.PlaybackStateChanged -= OnState;
        Player.PlaybackSession.PositionChanged -= OnSession;
        Player.PlaybackSession.NaturalDurationChanged -= OnSession;
        Player.VolumeChanged -= OnPlayer;
        Player.IsMutedChanged -= OnPlayer;
        Player.MediaOpened -= OnOpened;
        Player.MediaEnded -= OnEnded;
        Player.MediaFailed -= OnFailed;
        FreeTracks();
        Player.Source = null;
        Player.Dispose();
    }

    /// <summary>An application without a package has no ms-appx addresses for media.</summary>
    internal static Uri Resolve(Uri address) => address is { IsAbsoluteUri: true, Scheme: not "ms-appx" }
        ? address
        : new(Path.Combine(AppContext.BaseDirectory, Uri.UnescapeDataString(address.IsAbsoluteUri ? address.AbsolutePath : address.OriginalString).TrimStart('/')));

    void Load()
    {
        (HasFailed, isOpen, Subtitles) = (false, false, "");
        FreeTracks();
        var file = MediaSource.CreateFromUri(source);
        if (subtitles is null)
        {
            Player.Source = file;
            return;
        }
        file.ExternalTimedTextSources.Add(TimedTextSource.CreateFromUri(subtitles));
        var item = new MediaPlaybackItem(file);
        item.TimedMetadataTracksChanged += (_, _) => Send(() => ReadTracks(item));
        Player.Source = item;
        ReadTracks(item);
    }

    void ReadTracks(MediaPlaybackItem item)
    {
        for (var index = 0; index < item.TimedMetadataTracks.Count; index++)
        {
            var track = item.TimedMetadataTracks[index];
            if (tracks.Contains(track)) continue;
            item.TimedMetadataTracks.SetPresentationMode((uint)index, TimedMetadataTrackPresentationMode.ApplicationPresented);
            track.CueEntered += OnCue;
            track.CueExited += OnCue;
            tracks.Add(track);
        }
    }

    void FreeTracks()
    {
        foreach (var track in tracks)
        {
            track.CueEntered -= OnCue;
            track.CueExited -= OnCue;
        }
        tracks.Clear();
    }

    void OnCue(TimedMetadataTrack track, MediaCueEventArgs args) => Send(() =>
        Subtitles = string.Join('\n', track.ActiveCues.OfType<TimedTextCue>().SelectMany(cue => cue.Lines).Select(line => line.Text)));

    void OnState(MediaPlaybackSession session, object args)
    {
        var state = session.PlaybackState;
        Send(() =>
        {
            // The media keys of the keyboard and headphones stop and start the player too.
            if (state == MediaPlaybackState.Playing) IsPlaying = true;
            else if (state == MediaPlaybackState.Paused && isOpen) IsPlaying = false;
        });
    }

    void OnSession(MediaPlaybackSession session, object args) => Send(() => { });

    void OnPlayer(MediaPlayer player, object args) => Send(() => { });

    void OnOpened(MediaPlayer player, object args) => Send(() =>
    {
        isOpen = true;
        if (start is not { } position) return;
        start = null;
        Player.PlaybackSession.Position = position;
    });

    void OnEnded(MediaPlayer player, object args) => Send(() =>
    {
        if (IsLooping) return;
        IsPlaying = false;
        Ended?.Invoke(this, EventArgs.Empty);
    });

    void OnFailed(MediaPlayer player, MediaPlayerFailedEventArgs args) => Send(() => (IsPlaying, HasFailed) = (false, true));

    /// <summary>The events of the player come on other threads.</summary>
    void Send(Action change) => queue.TryEnqueue(() =>
    {
        if (isDisposed) return;
        change();
        Changed?.Invoke(this, EventArgs.Empty);
    });
}
