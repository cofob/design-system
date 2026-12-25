using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery;

/// <summary>A player without files and sound for tests and pictures. The time moves only with <see cref="Advance"/>.</summary>
sealed partial class SilentPlayer : ICfMediaPlayer
{
    public event EventHandler? Changed;
    public event EventHandler? Ended;

    public bool IsPlaying { get; private set; }
    public TimeSpan Position { get; set => Set(ref field, value); }
    public TimeSpan Duration { get; set => Set(ref field, value); } = TimeSpan.FromSeconds(2);
    public double Volume { get; set => Set(ref field, value); } = 1;
    public bool IsMuted { get; set => Set(ref field, value); }
    public bool IsLooping { get; set => Set(ref field, value); }
    public bool HasFailed { get; set => Set(ref field, value); }
    public string Subtitles { get; set => Set(ref field, value); } = "";

    public void Play()
    {
        IsPlaying = true;
        HasFailed = false;
        Changed?.Invoke(this, EventArgs.Empty);
    }

    public void Pause()
    {
        IsPlaying = false;
        Changed?.Invoke(this, EventArgs.Empty);
    }

    public FrameworkElement? CreatePicture() => null;

    public void Advance(TimeSpan time)
    {
        if (Position + time < Duration)
        {
            Position += time;
            return;
        }
        IsPlaying = false;
        Position = Duration;
        Ended?.Invoke(this, EventArgs.Empty);
    }

    void Set<T>(ref T field, T value)
    {
        field = value;
        Changed?.Invoke(this, EventArgs.Empty);
    }
}
