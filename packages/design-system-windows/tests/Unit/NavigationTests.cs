using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class NavigationTests
{
    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    static CfTabs Tabs(params string[] names)
    {
        var tabs = new CfTabs { Width = 400 };
        foreach (var name in names) tabs.Items.Add(new CfTab { Header = name, Content = $"Panel {name}" });
        return tabs;
    }

    static CfTab Tab(CfTabs tabs, int index) => (CfTab)tabs.Items[index];

    [TestMethod]
    public Task Pane_has_a_name_and_only_the_bars_that_it_needs() => Ui.Run(async app =>
    {
        var pane = await app.Show(new CfPane { Title = "Notes", Content = "Text", Width = 300, Height = 200 });
        Assert.AreEqual("Notes", Peer(pane).GetName());
        Assert.IsTrue(pane.Descendants().OfType<TextBlock>().Any(text => text.Text == "Text" && text.ActualHeight > 0));
        pane.Footer = new CfStatusBar { Children = { new TextBlock { Text = "8 pages" } } };
        pane.Actions = new Button { Content = "Edit" };
        await Ui.Settle();
        var bar = pane.Descendants().OfType<CfStatusBar>().Single();
        Assert.AreEqual(200, bar.TransformToVisual(pane).TransformPoint(new(0, 0)).Y + bar.ActualHeight, 1.5);
        Assert.AreEqual(AutomationControlType.StatusBar, Peer(bar).GetAutomationControlType());
    });

    [TestMethod]
    public Task Splitter_keeps_the_limits_with_the_keys() => Ui.Run(async app =>
    {
        var first = new CfSplitterPane { Label = "Notes", DefaultSize = new(200), MinSize = new(100), MaxSize = new(300) };
        var second = new CfSplitterPane { Label = "Text", MinSize = new(150) };
        var splitter = await app.Show(new CfSplitter { Width = 600, Height = 200, Panes = { first, second } });
        var (changed, committed) = (0, 0);
        splitter.SizesChanged += (_, _) => changed++;
        splitter.SizesCommitted += (_, _) => committed++;
        var line = splitter.Lines.Single();
        Assert.IsTrue(line.Press(VirtualKey.Right));
        Assert.AreEqual(216, first.ActualWidth, 0.6);
        Assert.IsTrue(line.Press(VirtualKey.End));
        Assert.AreEqual(300, first.ActualWidth, 0.6);
        Assert.IsTrue(line.Press(VirtualKey.Home));
        Assert.AreEqual(100, first.ActualWidth, 0.6);
        Assert.AreEqual((3, 3), (changed, committed));
        Assert.IsTrue(line.Press(VirtualKey.Enter));
        Assert.AreEqual(200, first.ActualWidth, 0.6);
        Assert.IsFalse(line.Press(VirtualKey.Up));
    });

    [TestMethod]
    public Task Splitter_keeps_the_focus_when_a_pane_opens_or_closes() => Ui.Run(async app =>
    {
        var button = new Button { Content = "Information" };
        var last = new CfSplitterPane { Size = new(150) };
        var splitter = await app.Show(new CfSplitter { Width = 600, Height = 200, Panes = { new() { Size = new(150) }, new() { Content = button } } });
        Assert.IsTrue(button.Focus(FocusState.Programmatic));
        splitter.Panes.Add(last);
        await Ui.Settle();
        Assert.AreSame(button, FocusManager.GetFocusedElement(app.Root.XamlRoot));
        Assert.HasCount(2, splitter.Lines.ToArray());
        splitter.Panes.RemoveAt(0);
        splitter.Panes.Remove(last);
        await Ui.Settle();
        Assert.AreSame(button, FocusManager.GetFocusedElement(app.Root.XamlRoot));
        Assert.HasCount(1, splitter.Children);
    });

    [TestMethod]
    public Task Splitter_goes_back_after_Escape_during_a_drag() => Ui.Run(async app =>
    {
        var first = new CfSplitterPane { Label = "Notes", DefaultSize = new(40, true) };
        var splitter = await app.Show(new CfSplitter { Width = 500, Height = 200, Panes = { first, new CfSplitterPane() } });
        var committed = 0;
        splitter.SizesCommitted += (_, _) => committed++;
        var line = splitter.Lines.Single();
        line.Begin(200);
        line.Drag(260);
        Assert.AreEqual(260, first.ActualWidth, 0.6);
        Assert.IsTrue(first.Size.IsPercent);
        Assert.IsTrue(line.Press(VirtualKey.Escape));
        splitter.UpdateLayout();
        Assert.AreEqual(200, first.ActualWidth, 0.6);
        Assert.AreEqual(0, committed);
        line.Begin(200);
        line.Drag(150);
        line.End();
        Assert.AreEqual(150, first.ActualWidth, 0.6);
        Assert.AreEqual(1, committed);
    });

    [TestMethod]
    public Task Splitter_line_has_a_range_for_assistive_technology() => Ui.Run(async app =>
    {
        var first = new CfSplitterPane { Label = "Notes", DefaultSize = new(200), MinSize = new(100), MaxSize = new(300) };
        var splitter = await app.Show(new CfSplitter { Width = 600, Height = 200, Panes = { first, new CfSplitterPane() } });
        var peer = Peer(splitter.Lines.Single());
        var range = (IRangeValueProvider)peer.GetPattern(PatternInterface.RangeValue);
        Assert.AreEqual("Notes", peer.GetName());
        Assert.AreEqual((200d, 100d, 300d), (Math.Round(range.Value), Math.Round(range.Minimum), Math.Round(range.Maximum)));
        range.SetValue(250);
        Assert.AreEqual(250, first.ActualWidth, 0.6);
    });

    [TestMethod]
    public Task Splitter_keys_follow_the_screen_from_right_to_left() => Ui.Run(async app =>
    {
        var first = new CfSplitterPane { DefaultSize = new(200) };
        var splitter = await app.Show(new CfSplitter
        {
            Width = 600, Height = 200, FlowDirection = FlowDirection.RightToLeft, Panes = { first, new CfSplitterPane() },
        });
        splitter.Lines.Single().Press(VirtualKey.Left);
        Assert.AreEqual(216, first.ActualWidth, 0.6);
    });

    [TestMethod]
    [DataRow(1, 5, "1 2 5")]
    [DataRow(1, 20, "1 2 20")]
    [DataRow(4, 20, "1 2 3 4 5 20")]
    [DataRow(3, 20, "1 2 3 4 20")]
    [DataRow(10, 20, "1 9 10 11 20")]
    [DataRow(18, 20, "1 17 18 19 20")]
    public void Pagination_shows_the_pages_around_the_current_one(int page, int last, string expected) =>
        Assert.AreEqual(expected, string.Join(' ', CfPagination.Visible(page, last, 1)));

    [TestMethod]
    public Task Pagination_changes_the_page_and_keeps_the_button() => Ui.Run(async app =>
    {
        var pages = await app.Show(new CfPagination { TotalPages = 3, Page = 2 });
        var changed = 0;
        pages.PageChanged += (_, _) => changed++;
        CfNavLink[] Buttons() => pages.Descendants().OfType<CfNavLink>().ToArray();
        var before = Buttons();
        Assert.AreEqual("Page 2", Peer(before[2]).GetName());
        Assert.IsTrue(before[2].IsCurrent);
        Ui.Click(before[4]);
        await Ui.Settle();
        Assert.AreEqual((3, 1), (pages.Page, changed));
        var after = Buttons();
        CollectionAssert.AreEqual(before, after);
        Assert.IsFalse(after[4].IsEnabled);
        Assert.IsTrue(after[4].AllowFocusWhenDisabled);
        Assert.IsTrue(((ISelectionItemProvider)Peer(after[3]).GetPattern(PatternInterface.SelectionItem)).IsSelected);
        pages.Page = 1;
        Assert.AreEqual(1, changed);
    });

    [TestMethod]
    public Task Stepper_says_which_steps_are_done_and_failed() => Ui.Run(async app =>
    {
        CfStep[] steps = [new() { Content = "Build" }, new() { Content = "Test", HasError = true, Description = "2 failed" }, new() { Content = "Deploy" }];
        var stepper = new CfStepper { CurrentIndex = 1, Width = 400 };
        foreach (var step in steps) stepper.Children.Add(step);
        await app.Show(stepper);
        CollectionAssert.AreEqual(new[] { $"{stepper.CompleteLabel}: Build", $"{stepper.ErrorLabel}: Test", "Deploy" }, steps.Select(step => Peer(step).GetName()).ToArray());
        Assert.AreEqual("2 failed", Peer(steps[1]).GetHelpText());
        Assert.AreEqual(2, Peer(steps[1]).GetPositionInSet());
        Assert.IsFalse(steps[2].IsTabStop);
        var changed = 0;
        stepper.CurrentIndexChanged += (_, _) => changed++;
        stepper.IsClickEnabled = true;
        await Ui.Settle();
        Assert.IsTrue(steps[2].IsTabStop);
        Ui.Click(steps[2]);
        Assert.AreEqual((2, 1), (stepper.CurrentIndex, changed));
    });

    /// <summary>WinUI can replace a ScrollViewer in the tree with the control around it. The tree then has no end.</summary>
    [TestMethod]
    public Task Tabs_are_the_children_of_their_control() => Ui.Run(async app =>
    {
        var tabs = await app.Show(Tabs("One", "Two"));
        var peer = Peer(tabs);
        for (var turn = 0; turn < 2; turn++)
        {
            var children = peer.GetChildren();
            CollectionAssert.AreEqual((AutomationPeer[])[Peer(Tab(tabs, 0)), Peer(Tab(tabs, 1))], children.Take(2).ToArray());
            Assert.HasCount(3, children);
            Assert.AreEqual("Scroller", ((FrameworkElement)((FrameworkElementAutomationPeer)children[2]).Owner).Name);
            Assert.AreEqual(peer, children[0].GetParent());
            Assert.IsNull(children[2].EventsSource);
        }
    });

    [TestMethod]
    public Task Tabs_select_with_the_arrow_keys() => Ui.Run(async app =>
    {
        var tabs = Tabs("One", "Two", "Three");
        Tab(tabs, 1).IsEnabled = false;
        await app.Show(tabs);
        Assert.IsTrue(tabs.Press(Tab(tabs, 0), VirtualKey.Right));
        Assert.AreEqual(2, tabs.SelectedIndex);
        await Ui.Settle();
        Assert.AreEqual("Panel Three", tabs.Descendants().OfType<CfTabPanel>().Single().Content);
        Assert.IsTrue(tabs.Press(Tab(tabs, 2), VirtualKey.Right));
        Assert.AreEqual(0, tabs.SelectedIndex);
        Assert.IsTrue(tabs.Press(Tab(tabs, 0), VirtualKey.End));
        Assert.AreEqual(2, tabs.SelectedIndex);
        Assert.IsTrue(tabs.Press(Tab(tabs, 2), VirtualKey.Home));
        Assert.AreEqual(0, tabs.SelectedIndex);
        Assert.IsFalse(tabs.Press(Tab(tabs, 0), VirtualKey.Down));
        tabs.FlowDirection = FlowDirection.RightToLeft;
        Assert.IsTrue(tabs.Press(Tab(tabs, 0), VirtualKey.Left));
        Assert.AreEqual(2, tabs.SelectedIndex);
    });

    [TestMethod]
    public Task Manual_tabs_move_only_the_focus() => Ui.Run(async app =>
    {
        var tabs = Tabs("One", "Two");
        tabs.IsManual = true;
        await app.Show(tabs);
        tabs.Press(Tab(tabs, 0), VirtualKey.Right);
        Assert.AreEqual(0, tabs.SelectedIndex);
        Assert.IsTrue(Tab(tabs, 1).IsTabStop);
        ((ISelectionItemProvider)Peer(Tab(tabs, 1)).GetPattern(PatternInterface.SelectionItem)).Select();
        Assert.AreEqual(1, tabs.SelectedIndex);
    });

    [TestMethod]
    public Task Tabs_with_one_key_have_the_same_selection() => Ui.Run(async app =>
    {
        var (first, second, other) = (Tabs("npm", "pnpm"), Tabs("yarn", "npm", "pnpm"), Tabs("npm", "pnpm"));
        (first.SyncKey, second.SyncKey) = ("manager", "manager");
        foreach (var tabs in (CfTabs[])[first, second, other]) await app.Show(tabs);
        first.SelectedIndex = 1;
        Assert.AreEqual((2, 0), (second.SelectedIndex, other.SelectedIndex));
    });

    [TestMethod]
    public Task Tabs_have_the_patterns_of_a_tab_list() => Ui.Run(async app =>
    {
        var tabs = await app.Show(Tabs("One", "Two"));
        Assert.AreEqual(AutomationControlType.Tab, Peer(tabs).GetAutomationControlType());
        Assert.HasCount(1, ((ISelectionProvider)Peer(tabs).GetPattern(PatternInterface.Selection)).GetSelection());
        var tab = Peer(Tab(tabs, 1));
        Assert.AreEqual((AutomationControlType.TabItem, "Two", 2, 2), (tab.GetAutomationControlType(), tab.GetName(), tab.GetPositionInSet(), tab.GetSizeOfSet()));
        Assert.AreEqual("One", Peer(tabs.Descendants().OfType<CfTabPanel>().Single()).GetName());
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Tabs_take_controls_as_content_and_change_the_theme(CfStyle style) => Ui.Run(async app =>
    {
        var tabs = new CfTabs { Width = 400, Height = 300, IsScrollable = false };
        tabs.Items.Add(new CfTab { Header = "One", Content = new CfPane { Content = new TextBox() } });
        tabs.Items.Add(new CfTab { Header = "Two", Content = new HyperlinkButton { Content = "Link" } });
        await app.Show(tabs);
        foreach (var index in (int[])[1, 0, 1])
        {
            tabs.SelectedIndex = index;
            await Ui.Settle();
        }
        tabs.Orientation = Orientation.Vertical;
        app.Root.RequestedTheme = ElementTheme.Dark;
        await Ui.Settle();
        app.Root.RequestedTheme = ElementTheme.Default;
        Assert.IsGreaterThan(0, tabs.Descendants().OfType<HyperlinkButton>().Single().ActualWidth);
    }, style);

    [TestMethod]
    public Task Navbar_moves_the_links_into_a_menu_and_back() => Ui.Run(async app =>
    {
        var link = new CfNavLink { Content = "Blog", IsCurrent = true };
        var bar = await app.Show(new CfNavbar { Brand = "Notes", Width = 600, Items = { link, new CfNavLink { Content = "About" } } });
        Assert.IsFalse(bar.IsCollapsed);
        Assert.AreEqual(AutomationLandmarkType.Navigation, Peer(bar).GetLandmarkType());
        bar.Width = 120;
        await Ui.Settle();
        Assert.IsTrue(bar.IsCollapsed);
        var button = bar.Part<Button>("MenuButton");
        Assert.AreEqual(bar.MenuLabel, Peer(button).GetName());
        Ui.Click(button);
        await Ui.Settle();
        Assert.IsTrue(bar.IsMenuOpen);
        Assert.IsGreaterThan(0, link.ActualWidth);
        Ui.Click(link);
        await Task.Delay(400);
        Assert.IsFalse(bar.IsMenuOpen);
        Assert.AreSame(button, FocusManager.GetFocusedElement(bar.XamlRoot));
        bar.Width = 600;
        await Ui.Settle();
        Assert.IsFalse(bar.IsCollapsed);
        Assert.IsTrue(bar.Descendants().Contains(link));
    });

    [TestMethod]
    public Task Lists_of_WinUI_take_the_style() => Ui.Run(async app =>
    {
        var bar = new BreadcrumbBar { ItemsSource = new[] { "Home", "Guides", "Themes" } };
        var selector = new SelectorBar { Items = { new SelectorBarItem { Text = "One", IsSelected = true }, new SelectorBarItem { Text = "Two" } } };
        await app.Show(bar);
        await app.Show(selector);
        var items = bar.Descendants().OfType<BreadcrumbBarItem>().ToArray();
        Assert.AreEqual(Visibility.Collapsed, items.Last().Part<TextBlock>("PART_ChevronTextBlock").Visibility);
        Assert.AreEqual("/", items.First(item => item.ActualWidth > 0).Part<TextBlock>("PART_ChevronTextBlock").Text);
        var clicked = "";
        bar.ItemClicked += (_, args) => clicked = (string)args.Item;
        Ui.Click(items.First(item => item.Content is "Home").Part<Button>("PART_ItemButton"));
        Assert.AreEqual("Home", clicked);
    });
}
