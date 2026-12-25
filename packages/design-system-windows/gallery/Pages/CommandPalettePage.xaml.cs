using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class CommandPalettePage : GalleryPage
{
    public CommandPalettePage() => InitializeComponent();

    public override Action[] Popups() =>
    [
        () => OpenCommands(this, null),
        () => Page(Display(), 1),
        () => Type(Display(), "nobody"),
    ];

    static CfCommandPalette With(CfCommandPalette palette, params CfCommandGroup[] groups)
    {
        foreach (var group in groups) palette.Groups.Add(group);
        return palette;
    }

    async void GoToPage(object sender, RoutedEventArgs args) => await With(new(), new CfCommandGroup
    {
        Label = "Pages",
        Commands = { new() { Label = "Components" }, new() { Label = "Installation" } },
    }).ShowAsync((FrameworkElement)sender);

    async void OpenCommands(object sender, RoutedEventArgs? args) => await With(
        new(),
        new CfCommandGroup { Label = "Navigation", Commands = { new() { Label = "Foundations", Keywords = "color theme" } } },
        new CfCommandGroup
        {
            Label = "Note",
            Commands =
            {
                new() { Label = "New note", Description = "Start an empty note", Shortcut = "Ctrl+N" },
                new() { Label = "Archive", Description = "Select a note first", IsEnabled = false },
            },
        }).ShowAsync((FrameworkElement)sender);

    async void ChangeStatus(object sender, RoutedEventArgs args)
    {
        var palette = With(new(), new CfCommandGroup { Label = "Set status", Commands = { new() { Label = "To do" }, new() { Label = "Done" } } });
        palette.CommandChosen += (_, command) => Status.Text = $"Status: {command.Label}";
        await palette.ShowAsync((FrameworkElement)sender);
    }

    CfCommandPalette Display()
    {
        var themes = new CfCommandGroup { Label = "Themes", Commands = { new() { Label = "Light" }, new() { Label = "Dark" } } };
        var palette = With(new() { BackLabel = "All commands" }, new CfCommandGroup
        {
            Label = "Display",
            Commands = { new() { Label = "Theme", Groups = { themes } }, new() { Label = "Compact view" } },
        });
        palette.CommandChosen += (_, command) => Preference.Text = command.Label;
        return palette;
    }

    async void Preferences(object sender, RoutedEventArgs args) => await Display().ShowAsync((FrameworkElement)sender);

    static CfCommandPalette People() => new()
    {
        Label = "People",
        Placeholder = "Name",
        EmptyLabel = "No people found",
        LoadingLabel = "Loading people",
        ErrorLabel = "Could not load people",
        Search = async (query, token) =>
        {
            await Task.Delay(400, token);
            var group = new CfCommandGroup { Label = "People" };
            foreach (var name in ((string[])["Anna Berg", "Marta Costa", "Omar Haddad"]).Where(name => name.Contains(query, StringComparison.CurrentCultureIgnoreCase)))
            {
                group.Commands.Add(new() { Label = name });
            }
            return (CfCommandGroup[])[group];
        },
    };

    async void FindPeople(object sender, RoutedEventArgs args) => await People().ShowAsync((FrameworkElement)sender);

    async void Assign(object sender, RoutedEventArgs args) => await With(
        new() { Label = "Assign to", Placeholder = "Search people", EmptyLabel = "No people found", CloseLabel = "Close people search" },
        new CfCommandGroup { Label = "People", Commands = { new() { Label = "Mira" }, new() { Label = "Sam" } } }).ShowAsync((FrameworkElement)sender);

    /// <summary>The picture shows the page of a command.</summary>
    void Page(CfCommandPalette palette, int page) => Show(palette, () => palette.Choose(palette.Groups[0].Commands[page - 1]));

    void Type(CfCommandPalette palette, string text) => Show(palette, () => palette.Input?.Text = text);

    async void Show(CfCommandPalette palette, Action change)
    {
        _ = palette.ShowAsync(this);
        while (palette.Input is null) await Shots.NextFrame();
        await Shots.NextFrame();
        change();
    }
}
