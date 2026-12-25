using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>The menu of the member who uses the app.</summary>
static class AccountMenu
{
    public static MenuFlyout Create(Session session)
    {
        var menu = new MenuFlyout();
        menu.Opening += (_, _) =>
        {
            menu.Items.Clear();
            menu.Items.Add(new CfMenuHeader { Text = session.Store.Me?.Name ?? "Account" });
            menu.Items.Add(Parts.MenuItem("Account", () => session.Navigator.Go("/account")));
            var shortcuts = Parts.MenuItem("Keyboard shortcuts", () => ShortcutsDialog.Open(session));
            shortcuts.KeyboardAcceleratorTextOverride = "F1";
            menu.Items.Add(shortcuts);
            menu.Items.Add(new CfMenuHeader { Text = "Theme" });
            foreach (var theme in Enum.GetValues<Theme>())
            {
                var item = new RadioMenuFlyoutItem { Text = $"{theme}", GroupName = "Theme", IsChecked = session.Store.Settings.Theme == theme };
                item.Click += (_, _) => session.Store.Change(settings => settings with { Theme = theme });
                menu.Items.Add(item);
            }
        };
        return menu;
    }
}
