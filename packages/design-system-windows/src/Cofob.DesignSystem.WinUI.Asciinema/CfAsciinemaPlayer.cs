using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.Web.WebView2.Core;
using Windows.Storage.Streams;

namespace Cofob.DesignSystem;

/// <summary>The state of a <see cref="CfAsciinemaPlayer"/>.</summary>
public enum CfAsciinemaPlayerStatus
{
    /// <summary>The recording or the player loads.</summary>
    Loading,

    /// <summary>A person can play the recording.</summary>
    Ready,

    /// <summary>The recording has an error, or WebView2 is not on the computer.</summary>
    Failed,
}

/// <summary>
/// Plays a recording of a terminal. It shows the asciinema player in a WebView2 with files of this package. The WebView2 has no
/// access to the network and to files, and it opens no links.
/// </summary>
public sealed partial class CfAsciinemaPlayer : Grid
{
    const string origin = "https://cofob-asciinema.invalid/";

    /// <summary>
    /// Connects the page with the application. The page waits for one message with a port, so that only its own script can use it.
    /// </summary>
    const string bridge =
        """
        (start) => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = ({ data }) => chrome.webview.postMessage(data);
          chrome.webview.addEventListener("message", ({ data }) => port1.postMessage(data));
          postMessage(start, location.origin, [port2]);
        }
        """;

    static readonly Dictionary<string, string> types = new() { ["index.html"] = "text/html", ["player.css"] = "text/css", ["player.js"] = "text/javascript" };

    static Task<CoreWebView2Environment>? environment;

    static DependencyProperty Register(string name, Type type, object? value, Action<CfAsciinemaPlayer> changed) =>
        DependencyProperty.Register(name, type, typeof(CfAsciinemaPlayer), new(value, (target, _) => changed((CfAsciinemaPlayer)target)));

    /// <summary>The text of an asciicast file.</summary>
    public static readonly DependencyProperty RecordingProperty = Register(nameof(Recording), typeof(string), null, player => player.Restart());

    /// <summary>How the recording plays.</summary>
    public static readonly DependencyProperty OptionsProperty = Register(nameof(Options), typeof(object), null, player => player.Restart());

    /// <summary>The name for assistive technology.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Terminal recording", player => player.Restart());

    /// <summary>The text while the player loads.</summary>
    public static readonly DependencyProperty LoadingTitleProperty = Register(nameof(LoadingTitle), typeof(string), "Terminal recording", player => player.ShowStatus());

    /// <summary>The text after an error.</summary>
    public static readonly DependencyProperty ErrorTitleProperty = Register(nameof(ErrorTitle), typeof(string), "Player failed to load", player => player.ShowStatus());

    /// <summary>The link for FallbackClick.</summary>
    public static readonly DependencyProperty FallbackLabelProperty = Register(nameof(FallbackLabel), typeof(string), "Open recording", player => player.ShowStatus());

    static readonly DependencyProperty scaleProperty = Register("Scale", typeof(double), 0d, player => player.SendStyle());

    readonly CfFullScreen screen = new();
    readonly InfoBar message = new() { IsClosable = false, IsOpen = true };
    readonly HyperlinkButton fallback = new();
    readonly Border place = new() { BorderThickness = new(1), Height = 1, Opacity = 0 };
    WebView2? view;
    CancellationTokenSource? run;
    EventHandler? fallbackClick;

    /// <summary>Creates the player.</summary>
    public CfAsciinemaPlayer()
    {
        fallback.Click += (_, _) => fallbackClick?.Invoke(this, EventArgs.Empty);
        place.SetBrush(Border.BackgroundProperty, CfColor.Canvas).SetBrush(Border.BorderBrushProperty, CfColor.Border);
        place.SetResource(Border.CornerRadiusProperty, "CfRadiusLg");
        this.SetResource(scaleProperty, "CfDensityScale");
        Children.Add(place);
        Children.Add(message);
        Loaded += (_, _) => Restart();
        Unloaded += (_, _) =>
        {
            if (!IsLoaded) Stop();
        };
        ActualThemeChanged += (_, _) => SendStyle();
        ShowStatus();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string? Recording { get => (string?)GetValue(RecordingProperty); set => SetValue(RecordingProperty, value); }
    public CfAsciinemaOptions Options { get => (CfAsciinemaOptions?)GetValue(OptionsProperty) ?? new(); set => SetValue(OptionsProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string LoadingTitle { get => (string)GetValue(LoadingTitleProperty); set => SetValue(LoadingTitleProperty, value); }
    public string ErrorTitle { get => (string)GetValue(ErrorTitleProperty); set => SetValue(ErrorTitleProperty, value); }
    public string FallbackLabel { get => (string)GetValue(FallbackLabelProperty); set => SetValue(FallbackLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>
    /// Gets the text of the recording in place of Recording. If it throws an exception, the player shows the error. The package does
    /// not use the network.
    /// </summary>
    public Func<CancellationToken, Task<string>>? Load
    {
        get;
        set
        {
            field = value;
            Restart();
        }
    }

    /// <summary>
    /// The folder of WebView2 for all players. An application that uses WebView2 itself does not need the same folder.
    /// </summary>
    public static string DataFolder { get; set; } =
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "cofob-asciinema");

    /// <summary>The state of the player.</summary>
    public CfAsciinemaPlayerStatus Status { get; private set; }

    /// <summary>The reason after an error, for a log. It is not a text for a person.</summary>
    public string? ErrorMessage { get; private set; }

    /// <summary>It plays now.</summary>
    public bool IsPlaying { get; private set; }

    /// <summary><see cref="Status"/> changed.</summary>
    public event EventHandler? StatusChanged;

    /// <summary><see cref="IsPlaying"/> changed.</summary>
    public event EventHandler? IsPlayingChanged;

    /// <summary>
    /// The person wants to open the recording in another way. The link is there while the player loads and after an error.
    /// </summary>
    public event EventHandler? FallbackClick
    {
        add
        {
            fallbackClick += value;
            ShowStatus();
        }
        remove
        {
            fallbackClick -= value;
            ShowStatus();
        }
    }

    /// <summary>Pictures have no WebView2, because it does not draw into them.</summary>
    internal static bool HasPage { get; set; } = true;

    /// <summary>The page.</summary>
    internal WebView2? View => view;

    /// <summary>Starts, or continues. Nothing happens before the player is ready.</summary>
    public void Play() => Send("play");

    /// <summary>Stops at the current position.</summary>
    public void Pause() => Send("pause");

    /// <summary>Goes to a position.</summary>
    public void Seek(TimeSpan position) => Send("seek", position.TotalSeconds);

    /// <summary>Goes to the end.</summary>
    public void SeekToEnd() => Send("seek", "100%");

    void Stop()
    {
        run?.Cancel();
        run = null;
        screen.Exit();
        place.Child = null;
        (place.Height, place.Opacity) = (1, 0);
        view?.Close();
        view = null;
        SetPlaying(false);
    }

    void Restart()
    {
        if (!IsLoaded) return;
        Stop();
        ErrorMessage = null;
        SetStatus(CfAsciinemaPlayerStatus.Loading);
        run = new();
        Run(run.Token);
    }

    async void Run(CancellationToken token)
    {
        try
        {
            // Several properties can change together.
            await Task.Yield();
            if (token.IsCancellationRequested) return;
            var recording = Load is null ? Recording : await Load(token);
            if (token.IsCancellationRequested || recording is null || !HasPage) return;
            view = new() { DefaultBackgroundColor = Microsoft.UI.Colors.Transparent };
            AutomationProperties.SetName(view, Label);
            place.Child = view;
            environment ??= CreateEnvironment();
            await view.EnsureCoreWebView2Async(await environment);
            if (token.IsCancellationRequested) return;
            Connect(view.CoreWebView2, recording);
            view.CoreWebView2.Navigate(origin + "index.html");
        }
        catch (OperationCanceledException) when (token.IsCancellationRequested)
        {
        }
        catch (Exception error)
        {
            // Without WebView2, the next player tries again.
            if (environment is { IsCompletedSuccessfully: false }) environment = null;
            Fail($"{error.GetType().Name} 0x{error.HResult:X8}: {error.Message}", token);
        }
    }

    static async Task<CoreWebView2Environment> CreateEnvironment() => await CoreWebView2Environment.CreateWithOptionsAsync(
        "", DataFolder, new() { AdditionalBrowserArguments = "--disable-background-networking --disable-component-update" });

    void Connect(CoreWebView2 page, string recording)
    {
        var settings = page.Settings;
        settings.AreBrowserAcceleratorKeysEnabled = false;
        settings.AreDefaultContextMenusEnabled = false;
        settings.AreDefaultScriptDialogsEnabled = false;
        settings.AreDevToolsEnabled = false;
        settings.AreHostObjectsAllowed = false;
        settings.IsBuiltInErrorPageEnabled = false;
        settings.IsGeneralAutofillEnabled = false;
        settings.IsPasswordAutosaveEnabled = false;
        // This check sends addresses to a server.
        settings.IsReputationCheckingRequired = false;
        settings.IsStatusBarEnabled = false;
        settings.IsZoomControlEnabled = false;
        var token = run!.Token;
        page.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All);
        page.WebResourceRequested += (sender, args) =>
        {
            try
            {
                args.Response = Respond(sender.Environment, args.Request.Uri, recording);
            }
            catch (Exception error)
            {
                // WebView2 hides the error and asks the network.
                DispatcherQueue.TryEnqueue(() => Fail($"{error.GetType().Name}: {error.Message}", token));
            }
        };
        page.NavigationStarting += (_, args) => args.Cancel = args.Uri != origin + "index.html";
        page.NewWindowRequested += (_, args) => args.Handled = true;
        page.PermissionRequested += (_, args) => args.State = CoreWebView2PermissionState.Deny;
        page.DownloadStarting += (_, args) => args.Cancel = true;
        page.ProcessFailed += (_, args) => Fail($"{args.ProcessFailedKind}", token);
        page.ContainsFullScreenElementChanged += (sender, _) =>
        {
            if (sender.ContainsFullScreenElement) screen.Enter(place);
            else screen.Exit();
        };
        page.WebMessageReceived += (_, args) =>
        {
            if (!token.IsCancellationRequested) Receive(args.TryGetWebMessageAsString());
        };
        page.NavigationCompleted += async (sender, args) =>
        {
            if (token.IsCancellationRequested) return;
            try
            {
                if (!args.IsSuccess) throw new InvalidOperationException($"{args.WebErrorStatus}");
                await sender.ExecuteScriptAsync($"({bridge})({JsonValue.Create(Options.Message(Label, Style())).ToJsonString()})");
            }
            catch (Exception error)
            {
                Fail(error.Message, token);
            }
        };
    }

    /// <summary>The files of the package and the recording. Everything else does not exist.</summary>
    internal static (string Type, Stream Content)? File(string address, string recording)
    {
        if (!address.StartsWith(origin, StringComparison.Ordinal)) return null;
        var name = address[origin.Length..];
        if (name == "recording") return ("text/plain", new MemoryStream(Encoding.UTF8.GetBytes(recording)));
        return types.TryGetValue(name, out var type) ? (type, typeof(CfAsciinemaPlayer).Assembly.GetManifestResourceStream(name)!) : null;
    }

    static CoreWebView2WebResourceResponse Respond(CoreWebView2Environment environment, string address, string recording)
    {
        if (File(address, recording) is not { } file) return environment.CreateWebResourceResponse(null, 404, "Not Found", "");
        // The page reads the stream later, and closes it.
        return environment.CreateWebResourceResponse(file.Content.AsRandomAccessStream(), 200, "OK", $"Content-Type: {file.Type}; charset=utf-8");
    }

    void Receive(string text)
    {
        using var json = JsonDocument.Parse(text);
        var value = json.RootElement.TryGetProperty("value", out var found) ? found : default;
        switch (json.RootElement.GetProperty("event").GetString())
        {
            case "ready":
                place.Opacity = 1;
                SetStatus(CfAsciinemaPlayerStatus.Ready);
                SendStyle();
                break;
            case "error":
                Fail("The recording has an error.", run!.Token);
                break;
            case "playing":
                SetPlaying(value.GetBoolean());
                break;
            case "height":
                // The page measures itself. On the full screen, its place keeps the height.
                if (!screen.IsOn) place.Height = Math.Max(1, value.GetDouble() + 2);
                break;
        }
    }

    void Send(string command, JsonNode? value = null)
    {
        if (Status != CfAsciinemaPlayerStatus.Ready) return;
        view?.CoreWebView2?.PostWebMessageAsString(new JsonObject { ["command"] = command, ["value"] = value }.ToJsonString());
    }

    void SendStyle() => Send("style", Style());

    /// <summary>The color mode and the density of the design system.</summary>
    new JsonObject Style() => new()
    {
        ["theme"] = ActualTheme == ElementTheme.Dark ? "dark" : "light",
        ["density"] = (double)GetValue(scaleProperty) switch { < 0.8 => "dense", > 0.95 => "comfortable", _ => "compact" },
    };

    void Fail(string reason, CancellationToken token)
    {
        if (token.IsCancellationRequested) return;
        Stop();
        ErrorMessage = reason;
        SetStatus(CfAsciinemaPlayerStatus.Failed);
    }

    void SetStatus(CfAsciinemaPlayerStatus status)
    {
        var isNew = Status != status;
        Status = status;
        ShowStatus();
        if (isNew) StatusChanged?.Invoke(this, EventArgs.Empty);
    }

    void SetPlaying(bool isPlaying)
    {
        if (IsPlaying == isPlaying) return;
        IsPlaying = isPlaying;
        IsPlayingChanged?.Invoke(this, EventArgs.Empty);
    }

    void ShowStatus()
    {
        var hasFailed = Status == CfAsciinemaPlayerStatus.Failed;
        message.Visibility = Status == CfAsciinemaPlayerStatus.Ready ? Visibility.Collapsed : Visibility.Visible;
        message.Title = hasFailed ? ErrorTitle : LoadingTitle;
        message.Severity = hasFailed ? InfoBarSeverity.Warning : InfoBarSeverity.Informational;
        fallback.Content = FallbackLabel;
        message.Content = fallbackClick is null ? null : fallback;
    }
}
