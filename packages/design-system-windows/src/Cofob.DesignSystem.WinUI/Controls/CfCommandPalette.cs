using System.Collections.ObjectModel;
using System.Globalization;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Markup;
using Windows.System;

namespace Cofob.DesignSystem;

/// <summary>A command in a <see cref="CfCommandPalette"/>.</summary>
[ContentProperty(Name = nameof(Groups))]
public sealed partial class CfCommand
{
    /// <summary>The text.</summary>
    public string Label { get; set; } = "";

    /// <summary>The text under the label.</summary>
    public string Description { get; set; } = "";

    /// <summary>The keys that run the command in the application, such as <c>Ctrl+N</c>. The list only shows them.</summary>
    public string Shortcut { get; set; } = "";

    /// <summary>More words for the search, with spaces between them.</summary>
    public string Keywords { get; set; } = "";

    /// <summary>The icon.</summary>
    public IconSource? Icon { get; set; }

    /// <summary>A person can run the command.</summary>
    public bool IsEnabled { get; set; } = true;

    /// <summary>Another page of commands. The command opens it.</summary>
    public Collection<CfCommandGroup> Groups { get; } = [];

    /// <summary>Runs after the palette is closed.</summary>
    public Action? Action { get; set; }

    /// <inheritdoc/>
    public override string ToString() => string.Join(", ", ((string[])[Label, Description, Shortcut]).Where(text => text.Length > 0));
}

/// <summary>Commands with a label.</summary>
[ContentProperty(Name = nameof(Commands))]
public sealed partial class CfCommandGroup
{
    /// <summary>The label.</summary>
    public string Label { get; set; } = "";

    /// <summary>The commands.</summary>
    public Collection<CfCommand> Commands { get; } = [];
}

/// <summary>
/// A dialog that searches and runs commands. Open it with <see cref="Cf.ShowAsync"/>, for example from a button with a
/// KeyboardAccelerator.
/// </summary>
[ContentProperty(Name = nameof(Groups))]
public sealed partial class CfCommandPalette : ContentDialog
{
    static DependencyProperty Register(string name, string text) =>
        DependencyProperty.Register(name, typeof(string), typeof(CfCommandPalette), new(text));

    /// <summary>The name of the dialog and the list.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), "Command palette");

    /// <summary>The text of the empty search field.</summary>
    public static readonly DependencyProperty PlaceholderProperty = Register(nameof(Placeholder), "Search commands");

    /// <summary>The text of a list without commands.</summary>
    public static readonly DependencyProperty EmptyLabelProperty = Register(nameof(EmptyLabel), "No commands found");

    /// <summary>The text while <see cref="Search"/> runs.</summary>
    public static readonly DependencyProperty LoadingLabelProperty = Register(nameof(LoadingLabel), "Loading results");

    /// <summary>The text after <see cref="Search"/> failed.</summary>
    public static readonly DependencyProperty ErrorLabelProperty = Register(nameof(ErrorLabel), "Could not load results");

    /// <summary>The name of the button that opens the page before.</summary>
    public static readonly DependencyProperty BackLabelProperty = Register(nameof(BackLabel), "Back");

    readonly Stack<CfCommand> pages = [];
    IReadOnlyList<CfCommandGroup> loaded = [];
    CancellationTokenSource? request;
    bool isLoading;
    bool hasFailed;
    CfCommand? chosen;
    TextBox? input;
    ListView? list;
    XamlRoot? root;

    // The view of a list needs its source.
    CollectionViewSource? source;

    /// <summary>Creates the palette.</summary>
    public CfCommandPalette()
    {
        DefaultStyleKey = typeof(CfCommandPalette);
        Cf.SetCloseLabel(this, "Close command palette");
        Opened += (_, _) =>
        {
            AutomationProperties.SetName(this, Label);
            root = XamlRoot;
            root.Changed += OnRootChanged;
            Start();
        };
        Closed += (_, _) =>
        {
            root?.Changed -= OnRootChanged;
            root = null;
            request?.Cancel();
            if (chosen is not { } command) return;
            chosen = null;
            command.Action?.Invoke();
            CommandChosen?.Invoke(this, command);
        };
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string Placeholder { get => (string)GetValue(PlaceholderProperty); set => SetValue(PlaceholderProperty, value); }
    public string EmptyLabel { get => (string)GetValue(EmptyLabelProperty); set => SetValue(EmptyLabelProperty, value); }
    public string LoadingLabel { get => (string)GetValue(LoadingLabelProperty); set => SetValue(LoadingLabelProperty, value); }
    public string ErrorLabel { get => (string)GetValue(ErrorLabelProperty); set => SetValue(ErrorLabelProperty, value); }
    public string BackLabel { get => (string)GetValue(BackLabelProperty); set => SetValue(BackLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>The commands.</summary>
    public ObservableCollection<CfCommandGroup> Groups { get; } = [];

    /// <summary>Loads more commands for a text, for example from a server. A new text cancels the token.</summary>
    public Func<string, CancellationToken, Task<IReadOnlyList<CfCommandGroup>>>? Search { get; set; }

    /// <summary>A person chose a command, and the palette is closed.</summary>
    public event EventHandler<CfCommand>? CommandChosen;

    /// <summary>The commands in the list.</summary>
    internal IReadOnlyList<CfCommand> Results { get; private set; } = [];

    internal string Status => ((TextBlock)GetTemplateChild("Status")).Text;

    internal TextBox? Input => input;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        // WinUI takes this part out of the template.
        var smoke = (UIElement?)GetTemplateChild("SmokeLayerBackground");
        smoke?.Tapped += (_, _) => Hide();
        base.OnApplyTemplate();
        input = (TextBox)GetTemplateChild("Input");
        list = (ListView)GetTemplateChild("List");
        AutomationProperties.SetName(input, Placeholder);
        AutomationProperties.SetName(list, Label);
        AutomationProperties.GetControlledPeers(input).Add(list);
        input.TextChanged += (_, _) => Typed();
        input.PreviewKeyDown += OnKey;
        var ring = (UIElement)GetTemplateChild("Ring");
        input.GotFocus += (_, _) => ring.Opacity = 1;
        input.LostFocus += (_, _) => ring.Opacity = 0;
        ((Button)GetTemplateChild("Back")).Click += (_, _) => GoBack();
        list.ItemClick += (_, args) => Choose((CfCommand)args.ClickedItem);
        list.ContainerContentChanging += (_, args) =>
        {
            if (args.Item is not CfCommand command) return;
            args.ItemContainer.IsEnabled = command.IsEnabled;
            // The text box keeps the focus.
            args.ItemContainer.AllowFocusOnInteraction = false;
            AutomationProperties.SetName(args.ItemContainer, command.ToString());
        };
        // The template can come after the event Opened.
        if (root is not null) Start();
    }

    void Start()
    {
        if (input is null) return;
        Place();
        Reset();
        // The parts of a template that comes late are not in the window yet.
        if (input.IsLoaded) input.Focus(FocusState.Programmatic);
        else input.Loaded += (_, _) => input.Focus(FocusState.Programmatic);
    }

    void OnRootChanged(XamlRoot sender, XamlRootChangedEventArgs args) => Place();

    void Place()
    {
        if (GetTemplateChild("BackgroundElement") is not Border surface || XamlRoot is null) return;
        var height = XamlRoot.Size.Height;
        surface.Margin = new(16, Math.Min(height * 0.12, 112), 16, 16);
        surface.MaxHeight = Math.Min(Math.Max(0, height - 32), 480);
    }

    void Reset()
    {
        pages.Clear();
        (loaded, isLoading, hasFailed) = ([], false, false);
        input!.Text = "";
        Render();
    }

    void Typed()
    {
        list!.SelectedItem = null;
        if (pages.Count == 0) Load(input!.Text);
        Render();
    }

    /// <summary>Loads commands after a short pause. The last results stay until the new ones come.</summary>
    async void Load(string query)
    {
        if (Search is not { } search) return;
        request?.Cancel();
        query = query.Trim();
        hasFailed = false;
        isLoading = query.Length > 0;
        if (!isLoading)
        {
            loaded = [];
            return;
        }
        var current = request = new CancellationTokenSource();
        try
        {
            await Task.Delay(200, current.Token);
            var groups = await search(query, current.Token);
            if (current.IsCancellationRequested) return;
            loaded = groups;
        }
        catch (Exception) when (!current.IsCancellationRequested)
        {
            // Every failure of the application's request has the same text.
            (loaded, hasFailed) = ([], true);
        }
        catch (OperationCanceledException)
        {
            return;
        }
        isLoading = false;
        Render();
    }

    static bool Fits(CfCommand command, string query)
    {
        var compare = CultureInfo.CurrentCulture.CompareInfo;
        var text = $"{command.Label} {command.Description} {command.Keywords}";
        return query.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)
            .All(word => compare.IndexOf(text, word, CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace) >= 0);
    }

    void Render()
    {
        if (list is null || input is null) return;
        var page = pages.TryPeek(out var opener) ? opener : null;
        var groups = (page?.Groups ?? (IEnumerable<CfCommandGroup>)Groups)
            .Select(group => new CfCommandList(group.Label, group.Commands.Where(command => Fits(command, input.Text))))
            .Concat(page is null ? loaded.Select(group => new CfCommandList(group.Label, group.Commands)) : [])
            .Where(group => group.Count > 0).ToArray();
        var active = list.SelectedItem as CfCommand;
        Results = groups.SelectMany(group => group).Cast<CfCommand>().ToArray();
        source = new() { IsSourceGrouped = true, Source = groups };
        list.ItemsSource = source.View;
        Activate(active is not null && Results.Contains(active) ? active : Results.FirstOrDefault(command => command.IsEnabled));
        list.Visibility = Show(groups.Length > 0);
        ((UIElement)GetTemplateChild("Back")).Visibility = Show(page is not null);
        AutomationProperties.SetName(GetTemplateChild("Back"), BackLabel);
        var title = (TextBlock)GetTemplateChild("PageTitle");
        title.Text = page?.Label ?? "";
        title.Visibility = Show(page is not null);
        var status = (TextBlock)GetTemplateChild("Status");
        var text = page is null && hasFailed ? ErrorLabel
            : page is null && isLoading ? LoadingLabel
            : groups.Length > 0 || (page is null && Search is not null && input.Text.Trim().Length == 0) ? "" : EmptyLabel;
        if (status.Text != text)
        {
            status.Text = text;
            CfAnnounce.Say(this, text, "CfCommandPalette");
        }
        status.Visibility = Show(text.Length > 0);

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }

    void Activate(CfCommand? command)
    {
        if (list is null || command is null) return;
        list.SelectedItem = command;
        list.ScrollIntoView(command);
    }

    void OnKey(object sender, KeyRoutedEventArgs args)
    {
        var enabled = Results.Where(command => command.IsEnabled).ToArray();
        var index = Array.IndexOf(enabled, list!.SelectedItem as CfCommand);
        switch (args.Key)
        {
            case VirtualKey.Down when enabled.Length > 0:
                Activate(enabled[(index + 1) % enabled.Length]);
                break;
            case VirtualKey.Up when enabled.Length > 0:
                Activate(enabled[(Math.Max(index, 0) - 1 + enabled.Length) % enabled.Length]);
                break;
            case VirtualKey.Home:
                Activate(enabled.FirstOrDefault());
                break;
            case VirtualKey.End:
                Activate(enabled.LastOrDefault());
                break;
            case VirtualKey.Enter:
                // A held key must not run a command on the page that it opened.
                if (index >= 0 && !args.KeyStatus.WasKeyDown) Choose(enabled[index]);
                break;
            case VirtualKey.Back when input!.Text.Length == 0 && pages.Count > 0:
                if (!args.KeyStatus.WasKeyDown) GoBack();
                break;
            default:
                return;
        }
        args.Handled = true;
    }

    internal void Choose(CfCommand command)
    {
        if (!command.IsEnabled) return;
        if (command.Groups.Count > 0)
        {
            pages.Push(command);
            OpenPage(null);
            CfAnnounce.Say(this, command.Label, "CfCommandPalette");
            return;
        }
        chosen = command;
        Hide();
    }

    internal void GoBack()
    {
        if (pages.Count > 0) OpenPage(pages.Pop());
    }

    void OpenPage(CfCommand? active)
    {
        request?.Cancel();
        isLoading = false;
        list!.SelectedItem = null;
        input!.Text = "";
        Render();
        Activate(active);
        input.Focus(FocusState.Programmatic);
    }
}

/// <summary>A group in the list. WinUI takes the items from the list itself.</summary>
sealed partial class CfCommandList(string label, IEnumerable<CfCommand> commands) : List<object>(commands)
{
    public string Label { get; } = label;

    public override string ToString() => Label;
}

/// <summary>A row in a <see cref="CfCommandPalette"/>. The template of the list uses it.</summary>
public sealed partial class CfCommandRow : Grid
{
    /// <summary>Creates the row.</summary>
    public CfCommandRow() => DataContextChanged += (_, _) => Update();

    void Update()
    {
        Children.Clear();
        if (DataContext is not CfCommand command) return;
        object? end = command.Groups.Count > 0
            ? new FontIcon { Glyph = "\uE76C", FontSize = 10, MirroredWhenRightToLeft = true }
            : command.Shortcut.Length > 0 ? new CfKbd { Keys = command.Shortcut } : null;
        Children.Add(new CfListItem
        {
            Leading = command.Icon?.CreateIconElement(),
            Label = command.Label,
            Description = command.Description,
            Trailing = end,
            FontWeight = FontWeights.Medium,
        });
    }
}
