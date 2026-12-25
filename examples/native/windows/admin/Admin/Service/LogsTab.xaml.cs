using System.Collections.ObjectModel;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.Admin.UI;

/// <summary>The log of a service. New lines come while the tab is open.</summary>
sealed partial class LogsTab : ServiceTab
{
    readonly Session session;
    readonly string serviceId;
    readonly LogFeed feed;

    /// <summary>The visible lines and their IDs. Only the new lines are added, so the person can read and select the others.</summary>
    readonly ObservableCollection<CfLogLine> lines = [];
    readonly List<long> ids = [];
    XamlRoot? root;
    ServiceStatus status;
    long last = -1;

    public LogsTab(Session session, string serviceId)
    {
        (this.session, this.serviceId) = (session, serviceId);
        InitializeComponent();
        foreach (var level in Enum.GetValues<LogLevel>()) Levels.Children.Add(new ToggleButton { Content = $"{level}", IsChecked = level != LogLevel.Debug });
        AutomationProperties.SetName(Log, $"Log of {serviceId}");
        Log.TimeZone = session.Store.Settings.TimeZone;
        Log.Language = Format.Culture.Name;
        Log.Lines = lines;
        feed = new(session.Store.Api, session.Clock, serviceId);
        feed.Changed += Show;
        feed.Load();
        Show();
    }

    LogLevel[] ChosenLevels => [.. Levels.SelectedValues.Select(Enum.Parse<LogLevel>)];

    string Query => Search.Text.Trim();

    internal override void Update(Service service)
    {
        if (status == service.Status) return;
        status = service.Status;
        Show();
    }

    internal override bool FocusSearch() => Search.Focus(FocusState.Keyboard);

    internal override void Close()
    {
        feed.Dispose();
        root?.Changed -= Fit;
    }

    void Open(object sender, RoutedEventArgs args)
    {
        if (root is not null) return;
        root = XamlRoot;
        root.Changed += Fit;
        Fit(root, null);
    }

    /// <summary>The log fills the window under the filters.</summary>
    void Fit(XamlRoot window, XamlRootChangedEventArgs? args) => Log.Height = Math.Max(256, window.Size.Height - 424);

    void Show()
    {
        var all = feed.Lines;
        var hasLines = all is { Count: > 0 } || all is not null && status == ServiceStatus.Running;
        Body.Visibility = hasLines ? Visibility.Visible : Visibility.Collapsed;
        Load.Visibility = hasLines ? Visibility.Collapsed : Visibility.Visible;
        if (!hasLines || all is null)
        {
            if (all is not null) Load.Show(status, () => new CfEmptyState { Title = "No lines", Description = $"{serviceId} is {$"{status}".ToLowerInvariant()}." });
            else if (feed.Error is { } error) Load.Show(error, () => LoadView.Failure("log", error, feed.Load));
            else Load.Show("Loading", () => LoadView.Lines("log"));
            return;
        }
        Failure.Message = $"{feed.Error} The next request starts in a moment.";
        Failure.IsOpen = feed.Error is not null;
        Failure.Visibility = feed.Error is null ? Visibility.Collapsed : Visibility.Visible;
        // The feed drops its oldest lines.
        while (ids.Count > 0 && (all.Count == 0 || ids[0] < all[0].Id))
        {
            ids.RemoveAt(0);
            lines.RemoveAt(0);
        }
        foreach (var line in LogFeed.Filter(all.Where(line => line.Id > last), ChosenLevels, Query))
        {
            ids.Add(line.Id);
            lines.Add(new(line.Text, line.Time, $"{line.Level}".ToLowerInvariant()));
        }
        if (all is [.., var newest]) last = newest.Id;
        Count.Text = $"{Format.Number(lines.Count)} of {Format.Number(all.Count)} lines{(feed.IsPaused ? ", paused" : "")}";
        Save.IsEnabled = lines.Count > 0;
        Pause.Content = feed.IsPaused ? "Continue" : "Pause";
    }

    void Filter(object? sender, object args)
    {
        // The first events come before the feed.
        if (feed is null) return;
        ids.Clear();
        lines.Clear();
        last = -1;
        Log.Query = Query;
        Show();
        Log.ScrollToEnd();
    }

    void PauseOrContinue(object sender, RoutedEventArgs args) => feed.IsPaused = !feed.IsPaused;

    async void SaveFile(object sender, RoutedEventArgs args)
    {
        // The lines that the person sees now.
        var text = LogFeed.Write(LogFeed.Filter(feed.Lines ?? Array.Empty<LogLine>(), ChosenLevels, Query));
        var picker = new Microsoft.Windows.Storage.Pickers.FileSavePicker(XamlRoot.ContentIslandEnvironment.AppWindowId) { SuggestedFileName = serviceId };
        picker.FileTypeChoices.Add("Log", [".log"]);
        if (await picker.PickSaveFileAsync() is not { } file) return;
        try
        {
            await File.WriteAllTextAsync(file.Path, text);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            session.Toasts.Show("The file was not saved", error.Message, CfTone.Danger);
        }
    }
}
