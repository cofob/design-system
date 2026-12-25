using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Path = Microsoft.UI.Xaml.Shapes.Path;

namespace Cofob.DesignSystem;

/// <summary>Controls for an audio file or a voice message.</summary>
public sealed partial class CfAudioPlayer : CfMediaControl
{
    /// <summary>
    /// The levels of a voice message from 0 to 1. They replace the timeline, and the player has no volume.
    /// </summary>
    public static readonly DependencyProperty WaveformProperty = Register(nameof(Waveform), typeof(object), null, owner: typeof(CfAudioPlayer));

    /// <summary>Creates the player.</summary>
    public CfAudioPlayer()
        : base("audio") => DefaultStyleKey = typeof(CfAudioPlayer);

    /// <inheritdoc cref="WaveformProperty"/>
    public IReadOnlyList<double>? Waveform { get => (IReadOnlyList<double>?)GetValue(WaveformProperty); set => SetValue(WaveformProperty, value); }

    T Part<T>(string name) => (T)(object)GetTemplateChild(name);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ConnectPlay(Part<Button>("Play"));
        ConnectPlay(Part<Button>("VoicePlay"));
        ConnectTimeline(Part<Slider>("Timeline"));
        ConnectTimeline(Part<Slider>("VoiceTimeline"));
        ConnectVolume(Part<Button>("Mute"), Part<Slider>("Volume"));
        // The slider of a voice message is not visible, so the levels show its focus.
        var (slider, ring) = (Part<Slider>("VoiceTimeline"), Part<Border>("FocusRing"));
        slider.GotFocus += (_, _) => ring.Opacity = slider.FocusState == FocusState.Keyboard ? 1 : 0;
        slider.LostFocus += (_, _) => ring.Opacity = 0;
        Update();
    }

    private protected override void Update()
    {
        if (GetTemplateChild("Full") is not FrameworkElement full) return;
        var isVoice = Waveform is not null;
        full.Visibility = isVoice ? Visibility.Collapsed : Visibility.Visible;
        Part<FrameworkElement>("Voice").Visibility = isVoice ? Visibility.Visible : Visibility.Collapsed;
        if (isVoice)
        {
            ShowPlay(Part<Button>("VoicePlay"), Part<FontIcon>("VoicePlayIcon"));
            ShowTimeline(Part<Slider>("VoiceTimeline"));
            var levels = Part<CfWaveform>("Levels");
            levels.Levels = Waveform;
            levels.Progress = Length > TimeSpan.Zero ? Elapsed / Length : 0;
            levels.Opacity = IsEnabled ? 1 : 0.5;
            // A short recording shows its length until it plays.
            Part<TextBlock>("VoiceTime").Text = Format(!IsPlaying && Position <= TimeSpan.Zero ? Length : Elapsed);
        }
        else
        {
            ShowPlay(Part<Button>("Play"), Part<FontIcon>("PlayIcon"));
            ShowTimeline(Part<Slider>("Timeline"));
            ShowVolume(Part<Button>("Mute"), Part<FontIcon>("MuteIcon"), Part<Slider>("Volume"));
            Part<TextBlock>("Time").Text = TimeText;
        }
        ShowError(Part<TextBlock>("ErrorText"));
    }
}

/// <summary>The levels of a voice message as lines. The part that has played has the accent color.</summary>
public sealed partial class CfWaveform : Grid
{
    readonly Path rest = Create(CfColor.BorderStrong), played = Create(CfColor.Accent);
    readonly RectangleGeometry clip = new();

    /// <summary>Creates the lines.</summary>
    public CfWaveform()
    {
        AutomationProperties.SetAccessibilityView(this, AccessibilityView.Raw);
        IsHitTestVisible = false;
        played.Clip = clip;
        Children.Add(rest);
        Children.Add(played);
        SizeChanged += (_, _) => Draw();
    }

    internal IReadOnlyList<double>? Levels
    {
        get;
        set
        {
            if (field == value) return;
            field = value;
            Draw();
        }
    }

    internal double Progress
    {
        get;
        set
        {
            field = value;
            clip.Rect = new(0, 0, ActualWidth * Math.Clamp(value, 0, 1), ActualHeight);
        }
    }

    static Path Create(CfColor color) =>
        new Path { StrokeThickness = 2, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round }.SetBrush(Shape.StrokeProperty, color);

    /// <summary>The top and the bottom of each line. The ends of a line are round and need a space of its own.</summary>
    internal static (double X, double Top, double Bottom)[] Lines(IReadOnlyList<double> levels, double width, double height) =>
        levels.Select((level, index) =>
        {
            var half = Math.Max(0.1, Math.Clamp(double.IsFinite(level) ? level : 0, 0, 1) * (height - 2)) / 2;
            return ((index + 0.5) * width / levels.Count, height / 2 - half, height / 2 + half);
        }).ToArray();

    void Draw()
    {
        var levels = Levels is null || ActualWidth == 0 ? [] : Lines(Levels, ActualWidth, ActualHeight);
        foreach (var path in (Path[])[rest, played])
        {
            // A geometry can have only one owner.
            var lines = new GeometryGroup();
            foreach (var (x, top, bottom) in levels) lines.Children.Add(new LineGeometry { StartPoint = new(x, top), EndPoint = new(x, bottom) });
            path.Data = lines;
        }
        Progress = Progress;
    }
}
