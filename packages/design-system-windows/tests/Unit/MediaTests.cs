using Cofob.Gallery;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.System;

namespace Cofob.DesignSystem.Tests;

/// <summary>The players and the recorder without files, sound, and a microphone.</summary>
[TestClass]
public class MediaTests
{
    static readonly Uri file = new("ms-appx:///Assets/buzzer.wav");

    readonly List<SilentPlayer> players = [];

    [TestInitialize]
    public void Start()
    {
        CfFullScreen.ChangesWindow = false;
        CfMediaControl.CreatePlayer = (_, _) =>
        {
            players.Add(new());
            return players[^1];
        };
    }

    static string Name(DependencyObject element) => AutomationProperties.GetName(element);

    [TestMethod]
    [DataRow(5, "0:05")]
    [DataRow(65.9, "1:05")]
    [DataRow(3605, "1:00:05")]
    [DataRow(-1, "0:00")]
    public void The_time_is_short(double seconds, string expected) => Assert.AreEqual(expected, CfMediaControl.Format(TimeSpan.FromSeconds(seconds)));

    [TestMethod]
    public Task Audio_plays_to_the_end() => Ui.Run(async app =>
    {
        var audio = await app.Show(new CfAudioPlayer { Width = 400, Source = file });
        // It loads the length, but it does not play.
        Assert.HasCount(1, players);
        Assert.IsFalse(players[0].IsPlaying);
        var (play, time, timeline) = (audio.Part<Button>("Play"), audio.Part<TextBlock>("Time"), audio.Part<Slider>("Timeline"));
        var events = "";
        audio.IsPlayingChanged += (_, _) => events += audio.IsPlaying ? "play " : "stop ";
        audio.Ended += (_, _) => events += "end";
        Assert.AreEqual("Play audio", Name(play));
        Assert.AreEqual("0:00 / 0:02", time.Text);
        Ui.Click(play);
        Assert.AreEqual("Pause audio", Name(play));
        players[0].Advance(TimeSpan.FromSeconds(1));
        Assert.AreEqual("0:01 / 0:02", time.Text);
        Assert.AreEqual(1, timeline.Value, 0.001);
        Assert.AreEqual("0:01 of 0:02", AutomationProperties.GetItemStatus(timeline));
        players[0].Advance(TimeSpan.FromSeconds(1));
        Assert.AreEqual("play stop end", events);
        Assert.AreEqual("Play audio", Name(play));
    });

    [TestMethod]
    public Task The_sliders_change_the_position_and_the_volume() => Ui.Run(async app =>
    {
        var audio = await app.Show(new CfAudioPlayer { Width = 400, Source = file });
        var (volume, mute) = (audio.Part<Slider>("Volume"), audio.Part<Button>("Mute"));
        audio.Part<Slider>("Timeline").Value = 1.5;
        Assert.AreEqual(1.5, players[0].Position.TotalSeconds, 0.001);
        volume.Value = 0.4;
        Assert.AreEqual(0.4, players[0].Volume, 0.001);
        Ui.Click(mute);
        Assert.IsTrue(players[0].IsMuted);
        Assert.AreEqual(0, volume.Value);
        Assert.AreEqual("Unmute audio", Name(mute));
        Ui.Click(mute);
        Assert.AreEqual(0.4, volume.Value, 0.001);
        // The sound comes back after the slider was at its start too.
        volume.Value = 0;
        Assert.IsTrue(players[0].IsMuted);
        Ui.Click(mute);
        Assert.AreEqual(0.4, players[0].Volume, 0.001);
        Assert.IsFalse(players[0].IsMuted);
    });

    [TestMethod]
    public Task A_file_with_a_known_length_loads_with_the_start() => Ui.Run(async app =>
    {
        var audio = await app.Show(new CfAudioPlayer { Width = 400, Source = file, DurationHint = TimeSpan.FromSeconds(75) });
        Assert.IsEmpty(players);
        Assert.AreEqual("0:00 / 1:15", audio.Part<TextBlock>("Time").Text);
        audio.Play();
        Assert.HasCount(1, players);
        Assert.AreEqual("0:00 / 0:02", audio.Part<TextBlock>("Time").Text);
    });

    [TestMethod]
    public Task A_player_stops_outside_the_window_and_keeps_its_position() => Ui.Run(async app =>
    {
        var audio = await app.Show(new CfAudioPlayer { Width = 400, Source = file });
        audio.Play();
        players[0].Advance(TimeSpan.FromSeconds(1));
        app.Root.Children.Clear();
        await Ui.Settle();
        Assert.IsFalse(audio.IsPlaying);
        await app.Show(audio);
        Assert.HasCount(2, players);
        Assert.AreEqual(1, players[1].Position.TotalSeconds, 0.001);
    });

    [TestMethod]
    public Task An_own_player_continues_outside_the_window() => Ui.Run(async app =>
    {
        var own = new SilentPlayer();
        var audio = await app.Show(new CfAudioPlayer { Width = 400, Player = own });
        audio.Play();
        app.Root.Children.Clear();
        await Ui.Settle();
        Assert.IsTrue(own.IsPlaying);
        Assert.IsEmpty(players);
    });

    [TestMethod]
    public Task An_error_is_visible_until_the_next_start() => Ui.Run(async app =>
    {
        var audio = await app.Show(new CfAudioPlayer { Width = 400, Source = file });
        var error = audio.Part<TextBlock>("ErrorText");
        Assert.AreEqual(Visibility.Collapsed, error.Visibility);
        players[0].HasFailed = true;
        Assert.AreEqual("Audio cannot be played", error.Text);
        Assert.AreEqual(Visibility.Visible, error.Visibility);
        audio.Play();
        Assert.AreEqual(Visibility.Collapsed, error.Visibility);
    });

    [TestMethod]
    public Task A_voice_message_has_levels_and_one_time() => Ui.Run(async app =>
    {
        var audio = await app.Show(new CfAudioPlayer
        {
            Width = 300,
            Source = file,
            DurationHint = TimeSpan.FromSeconds(2),
            Waveform = new double[] { 0, 0.5, 1 },
            Labels = new() { Play = "Play voice message" },
        });
        var (time, levels) = (audio.Part<TextBlock>("VoiceTime"), audio.Part<CfWaveform>("Levels"));
        Assert.AreEqual(Visibility.Collapsed, audio.Part<FrameworkElement>("Full").Visibility);
        Assert.AreEqual("Play voice message", Name(audio.Part<Button>("VoicePlay")));
        Assert.AreEqual("0:02", time.Text);
        Ui.Click(audio.Part<Button>("VoicePlay"));
        Assert.AreEqual("0:00", time.Text);
        players[0].Advance(TimeSpan.FromSeconds(1));
        Assert.AreEqual(0.5, levels.Progress, 0.001);
        audio.Part<Slider>("VoiceTimeline").Value = 0.5;
        Assert.AreEqual(0.25, levels.Progress, 0.001);
    });

    [TestMethod]
    public void The_lines_of_the_levels_are_in_the_middle()
    {
        var lines = CfWaveform.Lines(new[] { 0, 1, double.NaN, 2 }, 80, 28);
        CollectionAssert.AreEqual(new[] { 10d, 30, 50, 70 }, lines.Select(line => line.X).ToArray());
        Assert.AreEqual(0.1, lines[0].Bottom - lines[0].Top, 0.001);
        Assert.AreEqual((1d, 27d), (lines[1].Top, lines[1].Bottom));
        Assert.AreEqual(0.1, lines[2].Bottom - lines[2].Top, 0.001);
        Assert.AreEqual((1d, 27d), (lines[3].Top, lines[3].Bottom));
    }

    static CfVideoPlayer Video() => new() { Width = 480, Source = file, HorizontalAlignment = HorizontalAlignment.Left };

    [TestMethod]
    public Task A_video_shows_its_controls_after_the_start() => Ui.Run(async app =>
    {
        var video = Video();
        (video.IsMuted, video.IsLooping, video.Caption) = (true, true, "Chris");
        await app.Show(video);
        Assert.AreEqual((478 / 16d * 9) + 2, video.Part<Border>("Place").ActualHeight, 2);
        var (start, controls) = (video.Part<Button>("Start"), video.Part<FrameworkElement>("Controls"));
        Assert.AreEqual("Play video", Name(start));
        Assert.AreEqual(Visibility.Collapsed, controls.Visibility);
        Assert.AreEqual(Visibility.Collapsed, video.Part<FrameworkElement>("ErrorPlace").Visibility);
        Assert.AreEqual(Visibility.Collapsed, video.Part<FrameworkElement>("ErrorText").Visibility);
        Assert.IsTrue(players[0].IsMuted && players[0].IsLooping);
        Ui.Click(start);
        Assert.AreEqual(Visibility.Collapsed, start.Visibility);
        Assert.AreEqual(Visibility.Visible, controls.Visibility);
        Assert.IsTrue(video.HasControls);
        await Task.Delay(3500);
        Assert.IsFalse(video.HasControls);
        // The keyboard can still reach the controls.
        Assert.AreEqual(Visibility.Visible, controls.Visibility);
        video.Pause();
        Assert.IsTrue(video.HasControls);
    });

    [TestMethod]
    public Task The_keys_control_a_video() => Ui.Run(async app =>
    {
        var video = await app.Show(Video());
        players[0].Duration = TimeSpan.FromSeconds(60);
        Assert.IsTrue(video.OnKey(VirtualKey.K));
        Assert.IsTrue(video.IsPlaying);
        video.OnKey(VirtualKey.Right);
        video.OnKey(VirtualKey.Right);
        video.OnKey(VirtualKey.Left);
        Assert.AreEqual(5, video.Position.TotalSeconds, 0.001);
        video.OnKey(VirtualKey.Down);
        Assert.AreEqual(0.9, players[0].Volume, 0.001);
        video.OnKey(VirtualKey.M);
        Assert.IsTrue(players[0].IsMuted);
        video.OnKey(VirtualKey.Up);
        Assert.IsFalse(players[0].IsMuted);
        Assert.AreEqual(1, players[0].Volume, 0.001);
        video.OnKey(VirtualKey.Space);
        Assert.IsFalse(video.IsPlaying);
        Assert.IsFalse(video.OnKey(VirtualKey.A));
        Assert.IsFalse(video.OnKey(VirtualKey.Escape));
    });

    [TestMethod]
    public Task A_video_fills_the_window_and_comes_back() => Ui.Run(async app =>
    {
        var video = await app.Show(Video());
        video.Play();
        var (frame, button) = (video.Part<Grid>("Frame"), video.Part<Button>("FullScreen"));
        var place = frame.Parent;
        Ui.Click(button);
        await Ui.Settle();
        Assert.IsTrue(video.IsFullScreen);
        Assert.AreEqual("Exit fullscreen", Name(button));
        Assert.AreEqual(video.XamlRoot.Size.Width, frame.ActualWidth, 1);
        Assert.AreEqual(video.XamlRoot.Size.Height, frame.ActualHeight, 1);
        Assert.IsTrue(video.IsPlaying);
        Assert.HasCount(1, VisualTreeHelper.GetOpenPopupsForXamlRoot(video.XamlRoot));
        video.OnKey(VirtualKey.Escape);
        await Ui.Settle();
        Assert.IsFalse(video.IsFullScreen);
        Assert.AreSame(place, frame.Parent);
        Assert.IsEmpty(VisualTreeHelper.GetOpenPopupsForXamlRoot(video.XamlRoot));
        Assert.IsTrue(video.IsPlaying);
        video.ToggleFullScreen();
        app.Root.Children.Clear();
        await Ui.Settle();
        Assert.IsFalse(video.IsFullScreen);
    });

    [TestMethod]
    public Task Subtitles_and_errors_are_over_the_video() => Ui.Run(async app =>
    {
        var video = await app.Show(Video());
        video.Play();
        players[0].Subtitles = "Hello!";
        Assert.AreEqual("Hello!", video.Part<TextBlock>("SubtitlesText").Text);
        Assert.AreEqual(Visibility.Visible, video.Part<Border>("SubtitlesPlace").Visibility);
        players[0].Subtitles = "";
        Assert.AreEqual(Visibility.Collapsed, video.Part<Border>("SubtitlesPlace").Visibility);
        players[0].HasFailed = true;
        Assert.AreEqual("Video cannot be played", video.Part<TextBlock>("ErrorText").Text);
        Assert.AreEqual(Visibility.Visible, video.Part<Border>("ErrorPlace").Visibility);
    });

    [TestMethod]
    public Task A_recorder_shows_the_state_of_the_application() => Ui.Run(async app =>
    {
        var recorder = await app.Show(new CfVoiceRecorder { Width = 300 });
        var (text, send, cancel) = (recorder.Part<TextBlock>("StatusText"), recorder.Part<Button>("Send"), recorder.Part<Button>("Cancel"));
        var calls = "";
        recorder.Send += (_, _) => calls += "send ";
        recorder.Cancel += (_, _) => calls += "cancel";
        Assert.AreEqual("Voice message", FrameworkElementAutomationPeer.CreatePeerForElement(recorder).GetName());
        Assert.AreEqual("Waiting for the microphone", text.Text);
        Assert.IsFalse(send.IsEnabled);
        recorder.Status = CfVoiceRecorderStatus.Recording;
        recorder.Duration = TimeSpan.FromSeconds(12);
        recorder.Levels = Enumerable.Repeat(0.5, 500).ToArray();
        await Ui.Settle();
        Assert.AreEqual(Visibility.Collapsed, text.Visibility);
        Assert.AreEqual("0:12", recorder.Part<TextBlock>("TimeText").Text);
        var levels = recorder.Part<CfVoiceLevels>("LevelsPanel");
        Assert.HasCount((int)(levels.ActualWidth / 5), levels.Children);
        Ui.Click(send);
        Ui.Click(cancel);
        Assert.AreEqual("send cancel", calls);
        recorder.Status = CfVoiceRecorderStatus.Unavailable;
        Assert.AreEqual("The microphone is not available.", text.Text);
    });
}
