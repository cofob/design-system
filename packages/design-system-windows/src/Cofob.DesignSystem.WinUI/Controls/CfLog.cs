using System.Collections;
using System.Collections.Specialized;
using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>The color of a line in a <see cref="CfLog"/>.</summary>
public enum CfLogTone
{
    /// <summary>The color of the text.</summary>
    Default,

    /// <summary>A weak color.</summary>
    Muted,

    /// <summary>A warning.</summary>
    Warning,

    /// <summary>An error.</summary>
    Danger,
}

/// <summary>A line of a <see cref="CfLog"/>. The text can have several lines.</summary>
/// <param name="Text">The text.</param>
/// <param name="Time">The time. The log shows hours, minutes, and seconds.</param>
/// <param name="Level">The level, such as <c>info</c>.</param>
/// <param name="Tone">The color. Without it the color follows common names of the level: debug, warn, error.</param>
public sealed record CfLogLine(string Text, DateTimeOffset? Time = null, string? Level = null, CfLogTone? Tone = null)
{
    internal CfLogTone Color => Tone ?? Level?.ToLowerInvariant() switch
    {
        "trace" or "debug" => CfLogTone.Muted,
        "warn" or "warning" => CfLogTone.Warning,
        "error" or "fatal" or "critical" => CfLogTone.Danger,
        _ => CfLogTone.Default,
    };

    /// <summary>Two lines with the same text are different lines, so the list finds the right one.</summary>
    public bool Equals(CfLogLine? other) => ReferenceEquals(this, other);

    /// <inheritdoc/>
    public override int GetHashCode() => System.Runtime.CompilerServices.RuntimeHelpers.GetHashCode(this);
}

/// <summary>
/// Lines of text that follow the end. The log scrolls to a new line only if the person is at the end. A person can select lines
/// and copy them. Only the lines on the screen exist as elements, so a log can be long. The name comes from
/// AutomationProperties.Name.
/// </summary>
public sealed partial class CfLog : Control
{
    static DependencyProperty Register(string name, Type type, object? value, Action<CfLog> changed) =>
        DependencyProperty.Register(name, type, typeof(CfLog), new(value, (target, _) => changed((CfLog)target)));

    /// <summary>The lines: a list of <see cref="CfLogLine"/>. A list with change notifications updates the log.</summary>
    public static readonly DependencyProperty LinesProperty = Register(nameof(Lines), typeof(object), null, log => log.ShowLines());

    /// <summary>Marks each place with this text.</summary>
    public static readonly DependencyProperty QueryProperty = Register(nameof(Query), typeof(string), "", log => log.Refresh());

    /// <summary>Assistive technology reads new lines aloud. Use it only for a log with few lines.</summary>
    public static readonly DependencyProperty IsAnnouncedProperty = Register(nameof(IsAnnounced), typeof(bool), false, _ => { });

    /// <summary>The name of the time zone, such as <c>Asia/Tehran</c>. The default is UTC.</summary>
    public static readonly DependencyProperty TimeZoneProperty = Register(nameof(TimeZone), typeof(string), "UTC", log => log.Refresh());

    ListView? list;
    INotifyCollectionChanged? source;

    /// <summary>Creates the log.</summary>
    public CfLog()
    {
        DefaultStyleKey = typeof(CfLog);
        Loaded += (_, _) => ScrollToEnd();
        ActualThemeChanged += (_, _) => Refresh();
        RegisterPropertyChangedCallback(LanguageProperty, (_, _) => Refresh());
        RegisterPropertyChangedCallback(AutomationProperties.NameProperty, (_, _) => ShowName());
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public object? Lines { get => GetValue(LinesProperty); set => SetValue(LinesProperty, value); }
    public string Query { get => (string)GetValue(QueryProperty); set => SetValue(QueryProperty, value ?? ""); }
    public bool IsAnnounced { get => (bool)GetValue(IsAnnouncedProperty); set => SetValue(IsAnnouncedProperty, value); }
    public string TimeZone { get => (string)GetValue(TimeZoneProperty); set => SetValue(TimeZoneProperty, value); }
#pragma warning restore CS1591

    internal ListView? List => list;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        list = (ListView)GetTemplateChild("List");
        list.ContainerContentChanging += (_, args) =>
        {
            if (args.InRecycleQueue || args.ItemContainer.ContentTemplateRoot is not RichTextBlock text || args.Item is not CfLogLine line) return;
            Show(text, line);
            AutomationProperties.SetName(args.ItemContainer, TextOf(line));
        };
        list.KeyDown += (_, args) => args.Handled = Press(args.Key, IsControlDown());
        ShowName();
        ShowLines();
    }

    void ShowName()
    {
        if (list is not null) AutomationProperties.SetName(list, AutomationProperties.GetName(this));
    }

    static bool IsControlDown() => Microsoft.UI.Input.InputKeyboardSource.GetKeyStateForCurrentThread(VirtualKey.Control)
        .HasFlag(Windows.UI.Core.CoreVirtualKeyStates.Down);

    /// <summary>Control and C copies the selected lines in their order.</summary>
    internal bool Press(VirtualKey key, bool isControlDown)
    {
        if (key != VirtualKey.C || !isControlDown || list is not { SelectedItems.Count: > 0 }) return false;
        var lines = list.SelectedRanges.OrderBy(range => range.FirstIndex)
            .SelectMany(range => Enumerable.Range(range.FirstIndex, (int)range.Length))
            .Select(index => TextOf((CfLogLine)list.Items[index]));
        try
        {
            CfClipboard.Write(string.Join(Environment.NewLine, lines));
        }
        catch (System.Runtime.InteropServices.COMException)
        {
            // Another application uses the clipboard.
            return false;
        }
        return true;
    }

    /// <summary>Scrolls to the last line.</summary>
    public void ScrollToEnd()
    {
        if (list is { Items.Count: > 0 }) list.ScrollIntoView(list.Items[^1]);
    }

    void ShowLines()
    {
        if (list is null) return;
        source?.CollectionChanged -= OnLinesChanged;
        source = Lines as INotifyCollectionChanged;
        source?.CollectionChanged += OnLinesChanged;
        list.ItemsSource = Lines;
        ScrollToEnd();
    }

    void OnLinesChanged(object? sender, NotifyCollectionChangedEventArgs args)
    {
        if (!IsAnnounced || args is not { Action: NotifyCollectionChangedAction.Add, NewItems: IList added }) return;
        CfAnnounce.Say(this, string.Join("\n", added.OfType<CfLogLine>().Select(TextOf)), "log");
    }

    void Refresh()
    {
        foreach (var container in list?.ItemsPanelRoot?.Children.OfType<ListViewItem>().ToArray() ?? [])
        {
            if (container.ContentTemplateRoot is RichTextBlock text && list!.ItemFromContainer(container) is CfLogLine line) Show(text, line);
        }
    }

    CultureInfo Culture => ReadLocalValue(LanguageProperty) is string { Length: > 0 } language ? CultureInfo.GetCultureInfo(language) : CultureInfo.CurrentUICulture;

    string TimeOf(CfLogLine line) => line.Time is { } time ? CfFormat.Time(time, TimeZone, Culture) : "";

    internal string TextOf(CfLogLine line) =>
        string.Join(" ", ((string?[])[TimeOf(line), line.Level, line.Text]).Where(part => !string.IsNullOrEmpty(part)));

    void Show(RichTextBlock block, CfLogLine line)
    {
        block.Blocks.Clear();
        block.TextHighlighters.Clear();
        // A long line continues with a space of two characters. The fonts have a character width of about 0.58.
        var indent = Math.Round(FontSize * 0.58 * 2);
        var paragraph = new Paragraph { Margin = new(indent, 0, 0, 0), TextIndent = -indent };
        var length = 0;
        var tone = line.Color switch
        {
            CfLogTone.Muted => CfColor.TextMuted,
            CfLogTone.Warning => CfColor.Warning,
            CfLogTone.Danger => CfColor.Danger,
            _ => CfColor.Text,
        };
        if (TimeOf(line) is { Length: > 0 } time) Add($"{time}  ", CfColor.TextMuted);
        // The level has the color of the line. The text then keeps the color of a text, but a weak line is weak as a whole.
        if (line.Level is { Length: > 0 } level) Add($"{level.PadRight(5)}  ", tone);
        var start = length;
        Add(line.Text, line.Level is { Length: > 0 } && line.Color is not CfLogTone.Muted ? CfColor.Text : tone);
        block.Blocks.Add(paragraph);
        if (Query.Length == 0) return;
        var highlighter = new TextHighlighter
        {
            Background = (Brush)CfResources.Find(block, "CfMarkerBrush"),
            Foreground = (Brush)CfResources.Find(block, "CfMarkerContrastBrush"),
        };
        foreach (Match match in Regex.Matches(line.Text, Regex.Escape(Query), RegexOptions.CultureInvariant | RegexOptions.IgnoreCase))
        {
            highlighter.Ranges.Add(new(start + match.Index, match.Length));
        }
        if (highlighter.Ranges.Count > 0) block.TextHighlighters.Add(highlighter);

        void Add(string text, CfColor color)
        {
            paragraph.Inlines.Add(new Run { Text = text, Foreground = (Brush)CfResources.Find(this, $"Cf{color}Brush") });
            length += text.Length;
        }
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>Assistive technology finds the list, but not the frame.</summary>
    sealed partial class Peer(CfLog owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override bool IsControlElementCore() => false;
        protected override bool IsContentElementCore() => false;
    }
}
