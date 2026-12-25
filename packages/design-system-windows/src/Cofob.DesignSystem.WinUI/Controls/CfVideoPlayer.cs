using Microsoft.UI.Composition;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Input;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Hosting;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;
using Windows.System;
using DispatcherQueuePriority = Microsoft.UI.Dispatching.DispatcherQueuePriority;
using DispatcherQueueTimer = Microsoft.UI.Dispatching.DispatcherQueueTimer;

namespace Cofob.DesignSystem;

/// <summary>
/// A video with controls. Space or K plays, the arrow keys change the position and the volume, M turns the sound off, and F fills
/// the screen. AutomationProperties.Name is the name of the video.
/// </summary>
public sealed partial class CfVideoPlayer : CfMediaControl
{
    static DependencyProperty Register(string name, Type type, object? value, Action<CfMediaControl>? changed = null) =>
        Register(name, type, value, changed, typeof(CfVideoPlayer));

    /// <summary>A text under the video.</summary>
    public static readonly DependencyProperty CaptionProperty = Register(nameof(Caption), typeof(string), "");

    /// <summary>The width divided by the height.</summary>
    public static readonly DependencyProperty AspectRatioProperty = Register(nameof(AspectRatio), typeof(double), 16 / 9d, control => control.InvalidateMeasure());

    /// <summary>A picture until the video starts.</summary>
    public static readonly DependencyProperty PosterProperty = Register(nameof(Poster), typeof(ImageSource), null);

    /// <summary>The address of a WebVTT or SRT file with the subtitles of Source.</summary>
    public static readonly DependencyProperty SubtitlesProperty = Register(nameof(Subtitles), typeof(Uri), null, control => ((CfVideoPlayer)control).Reset());

    /// <summary>The video starts without sound.</summary>
    public static readonly DependencyProperty IsMutedProperty = Register(nameof(IsMuted), typeof(bool), false, control =>
    {
        if (((CfVideoPlayer)control).Active is { } player) player.IsMuted = ((CfVideoPlayer)control).IsMuted;
    });

    /// <summary>Starts again at the end.</summary>
    public static readonly DependencyProperty IsLoopingProperty = Register(nameof(IsLooping), typeof(bool), false, control =>
    {
        if (((CfVideoPlayer)control).Active is { } player) player.IsLooping = ((CfVideoPlayer)control).IsLooping;
    });

    readonly DispatcherQueueTimer idle;
    readonly CfFullScreen screen = new();
    Grid? frame;
    ICfMediaPlayer? pictured;
    bool hasStarted, isPointerOver, isIdle, isFocused;

    /// <summary>Creates the player.</summary>
    public CfVideoPlayer()
        : base("video")
    {
        DefaultStyleKey = typeof(CfVideoPlayer);
        screen.Changed += (_, _) =>
        {
            if (IsLoaded) MoveFocus("FullScreen", FocusState.Programmatic);
            Update();
        };
        idle = DispatcherQueue.CreateTimer();
        idle.Interval = TimeSpan.FromSeconds(3);
        idle.IsRepeating = false;
        idle.Tick += (_, _) =>
        {
            isIdle = true;
            ShowControls();
        };
        ActualThemeChanged += (_, _) => ShowColors();
        Unloaded += (_, _) =>
        {
            if (IsLoaded) return;
            idle.Stop();
            screen.Exit();
        };
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Caption { get => (string)GetValue(CaptionProperty); set => SetValue(CaptionProperty, value); }
    public double AspectRatio { get => (double)GetValue(AspectRatioProperty); set => SetValue(AspectRatioProperty, value); }
    public ImageSource? Poster { get => (ImageSource?)GetValue(PosterProperty); set => SetValue(PosterProperty, value); }
    public Uri? Subtitles { get => (Uri?)GetValue(SubtitlesProperty); set => SetValue(SubtitlesProperty, value); }
    public bool IsMuted { get => (bool)GetValue(IsMutedProperty); set => SetValue(IsMutedProperty, value); }
    public bool IsLooping { get => (bool)GetValue(IsLoopingProperty); set => SetValue(IsLoopingProperty, value); }
#pragma warning restore CS1591

    /// <summary>The video fills the screen.</summary>
    public bool IsFullScreen => screen.IsOn;

    internal bool HasControls { get; private set; }

    private protected override Uri? SubtitlesSource => Subtitles;

    T Part<T>(string name) => (T)(object)GetTemplateChild(name);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        frame = Part<Grid>("Frame");
        ConnectPlay(Part<Button>("Start"));
        ConnectPlay(Part<Button>("Play"));
        ConnectTimeline(Part<Slider>("Timeline"));
        ConnectVolume(Part<Button>("Mute"), Part<Slider>("Volume"));
        Part<Button>("FullScreen").Click += (_, _) => ToggleFullScreen();
        // The frame can be in another layer of the window, so the events come from it and not from the control.
        frame.KeyDown += OnFrameKeyDown;
        frame.SizeChanged += (_, _) => PlaceFrame();
        frame.PointerEntered += OnPointer;
        frame.PointerMoved += OnPointer;
        frame.PointerExited += (_, _) =>
        {
            isPointerOver = false;
            ShowControls();
        };
        frame.GotFocus += (_, args) => SetFocused((args.OriginalSource as Control)?.FocusState == FocusState.Keyboard);
        frame.LostFocus += (_, _) => SetFocused(false);
        var surface = Part<Border>("Surface");
        surface.Tapped += OnTapped;
        surface.DoubleTapped += (_, _) => ToggleFullScreen();
        pictured = null;
        ShowColors();
        Update();
    }

    void ShowColors() => (GetTemplateChild("BarBackground") as Border)?.SetBrush(
        Border.BackgroundProperty, ActualTheme == ElementTheme.Dark || CfResources.IsHighContrast ? CfColor.SurfaceRaised : CfColor.SurfaceInverse);

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        if (GetTemplateChild("Place") is FrameworkElement place)
        {
            var width = double.IsFinite(available.Width) ? available.Width : 320;
            place.Height = width / (AspectRatio > 0 ? AspectRatio : 16 / 9d);
        }
        return base.MeasureOverride(available);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Caption);

    private protected override void OnOpened(ICfMediaPlayer player)
    {
        if (IsMuted) player.IsMuted = true;
        if (IsLooping) player.IsLooping = true;
    }

    private protected override void OnClosing()
    {
        if (GetTemplateChild("Picture") is Border picture) picture.Child = null;
        (pictured, hasStarted) = (null, false);
    }

    private protected override void Update()
    {
        if (frame is null) return;
        var start = Part<Button>("Start");
        if (Active is { } player)
        {
            if (!hasStarted && (player.IsPlaying || player.HasFailed || player.Position > TimeSpan.Zero))
            {
                hasStarted = true;
                // The button of the start goes away.
                if (start.FocusState != FocusState.Unfocused) MoveFocus("Play", start.FocusState);
            }
            // The picture costs memory, so it comes with the start.
            if (hasStarted && pictured != player)
            {
                pictured = player;
                Part<Border>("Picture").Child = player.CreatePicture();
            }
        }
        start.Visibility = hasStarted ? Visibility.Collapsed : Visibility.Visible;
        SetName(start, Labels.Play ?? "Play video");
        ToolTipService.SetToolTip(start, null);
        var poster = Part<Image>("PosterImage");
        poster.Source = Poster;
        poster.Visibility = hasStarted ? Visibility.Collapsed : Visibility.Visible;
        ShowPlay(Part<Button>("Play"), Part<FontIcon>("PlayIcon"));
        ShowTimeline(Part<Slider>("Timeline"));
        ShowVolume(Part<Button>("Mute"), Part<FontIcon>("MuteIcon"), Part<Slider>("Volume"));
        Part<TextBlock>("Time").Text = TimeText;
        Part<FontIcon>("FullScreenIcon").Glyph = IsFullScreen ? "\uE73F" : "\uE740";
        SetName(Part<Button>("FullScreen"), IsFullScreen ? Labels.ExitFullScreen ?? "Exit fullscreen" : Labels.FullScreen ?? "Enter fullscreen");
        var subtitles = Part<TextBlock>("SubtitlesText");
        subtitles.Text = Active?.Subtitles ?? "";
        Part<UIElement>("SubtitlesPlace").Visibility = subtitles.Text.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        ShowError(Part<TextBlock>("ErrorText"));
        Part<UIElement>("ErrorPlace").Visibility = Part<UIElement>("ErrorText").Visibility;
        var caption = Part<TextBlock>("CaptionText");
        caption.Text = Caption;
        caption.Visibility = Caption.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        if (IsPlaying && !isIdle && !idle.IsRunning) idle.Start();
        ShowControls();
    }

    /// <summary>The controls are there under the pointer, with the focus of the keyboard, and while the video does not play.</summary>
    void ShowControls()
    {
        HasControls = hasStarted && (!IsPlaying || isFocused || (!isIdle && (isPointerOver || idle.IsRunning)));
        var bar = Part<FrameworkElement>("Controls");
        // The keyboard can reach the controls while they are not visible.
        bar.Visibility = hasStarted ? Visibility.Visible : Visibility.Collapsed;
        bar.Opacity = HasControls ? 1 : 0;
        bar.IsHitTestVisible = HasControls;
    }

    void SetFocused(bool value)
    {
        isFocused = value;
        ShowControls();
    }

    void OnPointer(object sender, PointerRoutedEventArgs args)
    {
        if (args.Pointer.PointerDeviceType == PointerDeviceType.Touch) return;
        isPointerOver = true;
        Wake();
    }

    /// <summary>Shows the controls, and hides them after a short time.</summary>
    void Wake()
    {
        isIdle = false;
        idle.Stop();
        idle.Start();
        ShowControls();
    }

    void OnTapped(object sender, TappedRoutedEventArgs args)
    {
        if (!IsEnabled || !hasStarted) return;
        // A finger has no hover, so a tap shows the controls first.
        if (args.PointerDeviceType != PointerDeviceType.Touch)
        {
            Toggle();
        }
        else if (HasControls && IsPlaying)
        {
            idle.Stop();
            isIdle = true;
            ShowControls();
        }
        else
        {
            Wake();
        }
    }

    void OnFrameKeyDown(object sender, KeyRoutedEventArgs args)
    {
        if (!IsEnabled || args.KeyStatus.IsMenuKeyDown || InputKeyboardSource.GetKeyStateForCurrentThread(VirtualKey.Control).HasFlag(Windows.UI.Core.CoreVirtualKeyStates.Down)) return;
        args.Handled = OnKey(args.Key);
    }

    internal bool OnKey(VirtualKey key)
    {
        switch (key)
        {
            case VirtualKey.Space or VirtualKey.K: Toggle(); break;
            case VirtualKey.Left: Seek(Position - TimeSpan.FromSeconds(5)); break;
            case VirtualKey.Right: Seek(Position + TimeSpan.FromSeconds(5)); break;
            case VirtualKey.Up: ChangeVolume(0.1); break;
            case VirtualKey.Down: ChangeVolume(-0.1); break;
            case VirtualKey.M: ToggleMute(); break;
            case VirtualKey.F: ToggleFullScreen(); break;
            case VirtualKey.Escape when IsFullScreen: screen.Exit(); break;
            default: return false;
        }
        Wake();
        return true;
    }

    /// <summary>Fills the screen, or goes back to the window.</summary>
    public void ToggleFullScreen()
    {
        if (IsFullScreen) screen.Exit();
        else if (GetTemplateChild("Place") is Border place) screen.Enter(place);
    }

    /// <summary>The element can take the focus only after the layout.</summary>
    void MoveFocus(string part, FocusState state) =>
        DispatcherQueue.TryEnqueue(DispatcherQueuePriority.Low, () => Part<Button>(part).Focus(state));

    void PlaceFrame()
    {
        // A narrow video has no slider for the volume.
        Part<UIElement>("Volume").Visibility = frame!.ActualWidth >= 416 ? Visibility.Visible : Visibility.Collapsed;
        var visual = ElementCompositionPreview.GetElementVisual(frame);
        if (IsFullScreen)
        {
            visual.Clip = null;
            return;
        }
        // The corner radius of a border does not cut the picture of a video.
        var radius = new System.Numerics.Vector2((float)Math.Max(0, ((CornerRadius)CfResources.Find(this, "CfRadiusLg")).TopLeft - 1));
        visual.Clip = visual.Compositor.CreateRectangleClip(0, 0, (float)frame.ActualWidth, (float)frame.ActualHeight, radius, radius, radius, radius);
    }
}
