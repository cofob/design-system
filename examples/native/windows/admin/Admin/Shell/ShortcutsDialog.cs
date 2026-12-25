using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The list of the keyboard shortcuts.</summary>
static class ShortcutsDialog
{
    /// <summary>The pages of Ctrl+1 to Ctrl+5.</summary>
    public static readonly (string Title, string Path)[] Pages =
        [("Overview", "/"), ("Services", "/services"), ("Backups", "/backups"), ("Members", "/members"), ("Account", "/account")];

    public static async void Open(Session session)
    {
        (string, string)[] general =
        [
            ("Open the command palette", "Ctrl+K"),
            ("Go to the search field of the page", "Ctrl+F"),
            ("Load the page again", "F5"),
            ("Go back", "Alt+Left"),
            ("Go forward", "Alt+Right"),
            ("Show the keyboard shortcuts", "F1"),
        ];
        await session.Show(new ContentDialog
        {
            Title = "Keyboard shortcuts",
            CloseButtonText = "Close",
            Size = CfSize.Md,
            Content = new StackPanel
            {
                Gap = CfGap.Lg,
                Children = { Group("General", general), Group("Pages", Pages.Select((page, index) => (page.Title, $"Ctrl+{index + 1}"))) },
            },
        });
    }

    static StackPanel Group(string title, IEnumerable<(string Label, string Keys)> shortcuts)
    {
        var list = new CfDescriptionList { Layout = CfDescriptionLayout.SideBySide, IsDivided = true, IsEndAligned = true };
        foreach (var (label, keys) in shortcuts) list.Children.Add(new CfDescription { Term = label, Content = new CfKbd { Keys = keys } });
        return new() { Gap = CfGap.Sm, Children = { Parts.Heading(title), list } };
    }
}
