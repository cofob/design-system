using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Data;

namespace Cofob.DesignSystem;

/// <summary>The texts of <see cref="CfAudioPlayer"/> and <see cref="CfVideoPlayer"/>. A text that is null is in English.</summary>
public sealed partial class CfMediaLabels
{
    /// <summary>The button that starts the playback.</summary>
    public string? Play { get; set; }

    /// <summary>The button that stops the playback.</summary>
    public string? Pause { get; set; }

    /// <summary>The slider of the position.</summary>
    public string? Timeline { get; set; }

    /// <summary>The button that turns the sound off.</summary>
    public string? Mute { get; set; }

    /// <summary>The button that turns the sound on.</summary>
    public string? Unmute { get; set; }

    /// <summary>The slider of the volume.</summary>
    public string? Volume { get; set; }

    /// <summary>The button that fills the screen with the video.</summary>
    public string? FullScreen { get; set; }

    /// <summary>The button that goes back to the window.</summary>
    public string? ExitFullScreen { get; set; }

    /// <summary>The visible text after an error.</summary>
    public string? Error { get; set; }

    /// <summary>The position and the length for assistive technology.</summary>
    public Func<string, string, string> Time { get; set; } = (position, duration) => $"{position} of {duration}";
}

/// <summary>The common part of <see cref="CfAudioPlayer"/> and <see cref="CfVideoPlayer"/>.</summary>
public abstract partial class CfMediaControl : Control
{
    private protected static DependencyProperty Register(string name, Type type, object? value, Action<CfMediaControl>? changed = null, Type? owner = null) =>
        DependencyProperty.Register(name, type, owner ?? typeof(CfMediaControl), new(value, (target, _) => (changed ?? (control => control.Update()))((CfMediaControl)target)));

    /// <summary>The address of the file: HTTPS, a file, or an ms-appx address.</summary>
    public static readonly DependencyProperty SourceProperty = Register(nameof(Source), typeof(Uri), null, control => control.Reset());

    /// <summary>A player in place of Source. It continues when the control is not in the window any more.</summary>
    public static readonly DependencyProperty PlayerProperty = Register(nameof(Player), typeof(object), null, control => control.Reset());

    /// <summary>The length until the player knows it. With it, the file loads only when it plays.</summary>
    public static readonly DependencyProperty DurationHintProperty = Register(nameof(DurationHint), typeof(TimeSpan), TimeSpan.Zero);

    /// <summary>The texts.</summary>
    public static readonly DependencyProperty LabelsProperty = Register(nameof(Labels), typeof(object), null);

    readonly string kind;
    ICfMediaPlayer? active;
    TimeSpan last;
    double volume = 1;
    bool isUpdating, isPlaying, isOwned;

    private protected CfMediaControl(string kind)
    {
        this.kind = kind;
        // The time runs from left to right in each language.
        FlowDirection = FlowDirection.LeftToRight;
        IsTabStop = false;
        Loaded += (_, _) =>
        {
            if (Player is not null || (Source is not null && (DurationHint == TimeSpan.Zero || last > TimeSpan.Zero))) Open();
            Update();
        };
        Unloaded += (_, _) =>
        {
            // An element that moves in the tree can load before it unloads.
            if (!IsLoaded) Close();
        };
        IsEnabledChanged += (_, _) => Update();
    }

    /// <inheritdoc cref="SourceProperty"/>
    public Uri? Source { get => (Uri?)GetValue(SourceProperty); set => SetValue(SourceProperty, value); }

    /// <inheritdoc cref="PlayerProperty"/>
    public ICfMediaPlayer? Player { get => (ICfMediaPlayer?)GetValue(PlayerProperty); set => SetValue(PlayerProperty, value); }

    /// <inheritdoc cref="DurationHintProperty"/>
    public TimeSpan DurationHint { get => (TimeSpan)GetValue(DurationHintProperty); set => SetValue(DurationHintProperty, value); }

    /// <inheritdoc cref="LabelsProperty"/>
    public CfMediaLabels Labels { get => (CfMediaLabels?)GetValue(LabelsProperty) ?? new(); set => SetValue(LabelsProperty, value); }

    /// <summary>It plays now.</summary>
    public bool IsPlaying => active?.IsPlaying == true;

    /// <summary>The position in the file.</summary>
    public TimeSpan Position => active?.Position ?? last;

    /// <summary>The playback started or stopped.</summary>
    public event EventHandler? IsPlayingChanged;

    /// <summary>The playback reached its end.</summary>
    public event EventHandler? Ended;

    /// <summary>Tests and pictures use no player of Windows.</summary>
    internal static Func<Uri, Uri?, ICfMediaPlayer> CreatePlayer { get; set; } = (source, subtitles) => new CfMediaPlayer(source, subtitles);

    private protected ICfMediaPlayer? Active => active;

    private protected virtual Uri? SubtitlesSource => null;

    private protected TimeSpan Length => active?.Duration is { Ticks: > 0 } known ? known : DurationHint;

    /// <summary>A live stream has no length, but it has a position.</summary>
    private protected TimeSpan Elapsed => Length > TimeSpan.Zero && Position > Length ? Length : Position;

    private protected bool IsSilent => active is { } player && (player.IsMuted || player.Volume == 0);

    /// <summary>Starts, or continues.</summary>
    public void Play()
    {
        Open();
        active?.Play();
    }

    /// <summary>Stops at the current position.</summary>
    public void Pause() => active?.Pause();

    /// <summary>Goes to a position.</summary>
    public void Seek(TimeSpan position)
    {
        Open();
        if (active is null) return;
        if (Length > TimeSpan.Zero && position > Length) position = Length;
        active.Position = position < TimeSpan.Zero ? TimeSpan.Zero : position;
    }

    /// <summary>Turns the sound off or on.</summary>
    public void ToggleMute()
    {
        Open();
        if (active is null) return;
        if (!IsSilent)
        {
            volume = active.Volume;
            active.IsMuted = true;
            return;
        }
        active.IsMuted = false;
        if (active.Volume == 0) active.Volume = volume;
    }

    private protected void Toggle()
    {
        if (IsPlaying) Pause();
        else Play();
    }

    private protected void SetVolume(double value)
    {
        Open();
        if (active is null) return;
        value = Math.Clamp(value, 0, 1);
        if (value > 0) volume = value;
        active.Volume = value;
        active.IsMuted = value == 0;
    }

    private protected void ChangeVolume(double step) => SetVolume((active is null || IsSilent ? volume : active.Volume) + step);

    /// <summary>The player exists. This is the moment to set its properties.</summary>
    private protected virtual void OnOpened(ICfMediaPlayer player)
    {
    }

    /// <summary>The player is going away.</summary>
    private protected virtual void OnClosing()
    {
    }

    void Open()
    {
        if (active is not null || (Player is null && Source is null)) return;
        isOwned = Player is null;
        active = Player ?? CreatePlayer(Source!, SubtitlesSource);
        active.Changed += OnChanged;
        active.Ended += OnEnded;
        OnOpened(active);
        if (isOwned && last > TimeSpan.Zero) active.Position = last;
        Update();
    }

    /// <summary>A control that comes back to the window has its last position.</summary>
    void Close()
    {
        if (active is not { } player) return;
        OnClosing();
        player.Changed -= OnChanged;
        player.Ended -= OnEnded;
        active = null;
        if (!isOwned) return;
        last = player.Position;
        (player as IDisposable)?.Dispose();
        ReportPlaying();
    }

    private protected void Reset()
    {
        Close();
        last = TimeSpan.Zero;
        if (IsLoaded && (Player is not null || DurationHint == TimeSpan.Zero)) Open();
        Update();
    }

    void OnChanged(object? sender, EventArgs args)
    {
        ReportPlaying();
        Update();
    }

    void ReportPlaying()
    {
        if (isPlaying == IsPlaying) return;
        isPlaying = IsPlaying;
        IsPlayingChanged?.Invoke(this, EventArgs.Empty);
    }

    void OnEnded(object? sender, EventArgs args) => Ended?.Invoke(this, EventArgs.Empty);

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this);

    private protected abstract void Update();

    /// <summary>Such as 1:05 or 1:00:05.</summary>
    internal static string Format(TimeSpan time)
    {
        var seconds = Math.Max(0, (long)time.TotalSeconds);
        return seconds >= 3600 ? $"{seconds / 3600}:{seconds / 60 % 60:00}:{seconds % 60:00}" : $"{seconds / 60}:{seconds % 60:00}";
    }

    private protected string TimeText => $"{Format(Elapsed)} / {Format(Length)}";

    private protected void ConnectPlay(Button button) => button.Click += (_, _) => Toggle();

    private protected void ConnectTimeline(Slider slider)
    {
        slider.ThumbToolTipValueConverter = new TimeConverter();
        slider.ValueChanged += (_, args) =>
        {
            if (isUpdating) return;
            if (Length > TimeSpan.Zero) Seek(TimeSpan.FromSeconds(args.NewValue));
            else Update();
        };
    }

    private protected void ConnectVolume(Button button, Slider slider)
    {
        button.Click += (_, _) => ToggleMute();
        slider.ThumbToolTipValueConverter = new PercentConverter();
        slider.ValueChanged += (_, args) =>
        {
            if (!isUpdating) SetVolume(args.NewValue);
        };
    }

    private protected void ShowPlay(Button button, FontIcon icon)
    {
        icon.Glyph = IsPlaying ? "\uE769" : "\uE768";
        SetName(button, IsPlaying ? Labels.Pause ?? $"Pause {kind}" : Labels.Play ?? $"Play {kind}");
    }

    private protected void ShowTimeline(Slider slider)
    {
        var length = Math.Max(Length.TotalSeconds, 0.01);
        isUpdating = true;
        slider.Maximum = length;
        slider.StepFrequency = 0.01;
        slider.SmallChange = Math.Min(5, length / 10);
        slider.LargeChange = Math.Min(30, length / 5);
        slider.Value = Length > TimeSpan.Zero ? Elapsed.TotalSeconds : 0;
        isUpdating = false;
        AutomationProperties.SetName(slider, Labels.Timeline ?? "Playback position");
        AutomationProperties.SetItemStatus(slider, Labels.Time(Format(Elapsed), Format(Length)));
    }

    private protected void ShowVolume(Button button, FontIcon icon, Slider slider)
    {
        icon.Glyph = IsSilent ? "\uE74F" : "\uE767";
        SetName(button, IsSilent ? Labels.Unmute ?? $"Unmute {kind}" : Labels.Mute ?? $"Mute {kind}");
        var value = active is null ? volume : IsSilent ? 0 : active.Volume;
        isUpdating = true;
        slider.Value = value;
        isUpdating = false;
        AutomationProperties.SetName(slider, Labels.Volume ?? "Volume");
        AutomationProperties.SetItemStatus(slider, CfFormat.Number(value, "P0"));
    }

    private protected void ShowError(TextBlock text)
    {
        var message = active?.HasFailed == true ? Labels.Error ?? $"{char.ToUpperInvariant(kind[0])}{kind[1..]} cannot be played" : "";
        if (text.Text == message) return;
        text.Text = message;
        text.Visibility = message.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        if (message.Length > 0) CfAnnounce.Say(this, message, nameof(CfMediaControl));
    }

    private protected static void SetName(Button button, string name)
    {
        if (AutomationProperties.GetName(button) == name) return;
        AutomationProperties.SetName(button, name);
        ToolTipService.SetToolTip(button, name);
    }

    sealed partial class TimeConverter : IValueConverter
    {
        public object Convert(object value, Type targetType, object parameter, string language) => Format(TimeSpan.FromSeconds((double)value));
        public object ConvertBack(object value, Type targetType, object parameter, string language) => throw new NotSupportedException();
    }

    sealed partial class PercentConverter : IValueConverter
    {
        public object Convert(object value, Type targetType, object parameter, string language) => CfFormat.Number((double)value, "P0");
        public object ConvertBack(object value, Type targetType, object parameter, string language) => throw new NotSupportedException();
    }
}
