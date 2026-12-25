using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem.Tests;

/// <summary>A layout that changes itself again and again keeps the thread of the window busy, and the application does not answer.</summary>
[TestClass]
public class LayoutPassTests
{
    static readonly string[] names =
        ["Overview", "Issues", "Notifications", "Appearance", "Connections", "Developers", "Billing", "Invoices", "Members", "Exports"];

    static SelectorBar Bar(int selected)
    {
        var bar = new SelectorBar();
        for (var index = 0; index < names.Length; index++) bar.Items.Add(new SelectorBarItem { Text = names[index], IsSelected = index == selected });
        return bar;
    }

    static async Task Check(Ui.App app, FrameworkElement element, string name)
    {
        await app.Show(element);
        foreach (var width in (double[])[180, 319.5, 320, 480.3, 641, 900])
        {
            element.Width = width;
            await Task.Delay(300);
            var passes = 0;
            void Count(object? sender, object args) => passes++;
            element.LayoutUpdated += Count;
            await Task.Delay(1000);
            element.LayoutUpdated -= Count;
            Assert.AreEqual(0, passes, $"{name} with the width {width}");
        }
        app.Root.Children.Clear();
    }

    [TestMethod]
    [DataRow("TabNav", CfStyle.Cofob)]
    [DataRow("TabNav", CfStyle.System)]
    [DataRow("Tabs", CfStyle.Cofob)]
    [DataRow("Breadcrumbs", CfStyle.Cofob)]
    [DataRow("Heading", CfStyle.Cofob)]
    [DataRow("MenuBar", CfStyle.Cofob)]
    [DataRow("Navbar", CfStyle.Cofob)]
    [DataRow("Text", CfStyle.Cofob)]
    [DataRow("PageLinks", CfStyle.Cofob)]
    public Task A_stable_control_has_no_more_layout_passes(string name, CfStyle style) => Ui.Run(async app =>
    {
        FrameworkElement element;
        switch (name)
        {
            case "TabNav":
                var bar = Bar(8);
                Cf.ShowSelectedItem(bar);
                element = bar;
                break;
            case "Tabs":
                var tabs = new CfTabs();
                foreach (var tab in names) tabs.Items.Add(new CfTab { Header = tab, Content = new TextBlock { Text = tab } });
                tabs.SelectedIndex = 8;
                element = tabs;
                break;
            case "Breadcrumbs":
                element = new BreadcrumbBar { ItemsSource = names };
                break;
            case "Heading":
                var heading = new TextBlock { Text = string.Join(' ', names) };
                Cf.SetHeading(heading, 1);
                element = heading;
                break;
            case "MenuBar":
                var menu = new MenuBar();
                foreach (var title in names) menu.Items.Add(new MenuBarItem { Title = title });
                element = menu;
                break;
            case "Navbar":
                var navbar = new CfNavbar { Brand = "Notes" };
                foreach (var link in names) navbar.Items.Add(new CfNavLink { Content = link });
                element = navbar;
                break;
            case "Text":
                element = new CfInline { Children = { new CfCode { Text = "npm ci" }, new CfKbd { Keys = "Ctrl+S" }, new TextBlock { Text = string.Join(' ', names), TextWrapping = TextWrapping.Wrap } } };
                break;
            default:
                element = new CfPageLinks { Children = { new CfPageLink { Label = "Previous", Content = "Install the server" }, new CfPageLink { Label = "Next", Content = "Check the connection", IsNext = true } } };
                break;
        }
        await Check(app, element, name);
    }, style);

    /// <summary>
    /// A window outside the screen does not scroll, so this measures only the place. The test of the gallery scrolls. Without
    /// scrolling the view creates only the items near the start, so the item in the middle must begin in the visible part.
    /// </summary>
    [TestMethod]
    [DataRow(0, 0)]
    [DataRow(3, 0.5)]
    [DataRow(9, 1)]
    public Task Tab_nav_scrolls_to_the_selected_item(int selected, double place) => Ui.Run(async app =>
    {
        var bar = Bar(selected);
        bar.Width = 300;
        await app.Show(bar);
        var scroll = Cf.ScrollView(bar)!;
        Assert.IsGreaterThan(600, scroll.ExtentWidth);
        // The view creates the items outside the visible part some time later.
        for (var wait = 0; wait < 50 && !Cf.SelectedOffset(bar, scroll)!.Value.IsExact; wait++) await Task.Delay(100);
        var (offset, _) = Cf.SelectedOffset(bar, scroll)!.Value;
        if (place is 0 or 1)
        {
            Assert.AreEqual(place * scroll.ScrollableWidth, offset, 0.6);
            return;
        }
        var item = bar.Items[selected];
        var left = item.TransformToVisual(scroll.Content).TransformPoint(default).X;
        Assert.AreEqual(150, left + item.ActualWidth / 2 - offset, 0.6);
    });
}
