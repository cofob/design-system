using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class ChoiceTests
{
    static AutomationPeer Peer(UIElement element) => FrameworkElementAutomationPeer.CreatePeerForElement(element);

    static CfCombobox Cities() => new()
    {
        Header = "City",
        Width = 300,
        Options =
        {
            new() { Value = "tll", Label = "Tallinn", Group = "Europe" },
            new() { Value = "ber", Label = "Berlin", Group = "Europe", Description = "Capital of Germany" },
            new() { Value = "tyo", Label = "Tokyo", Group = "Asia" },
            new() { Value = "sel", Label = "Seoul", Group = "Asia", IsEnabled = false },
        },
    };

    static string[] Labels(CfCombobox field) => [.. field.Results.Select(option => option.Label)];

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Checkbox_group(CfStyle style) => Ui.Run(async app =>
    {
        var changes = 0;
        var group = new CfCheckboxGroup
        {
            Header = "Notifications",
            Children = { new CheckBox { Content = "Email", Tag = "email" }, new CheckBox { Content = "Push" }, new CheckBox { Content = "SMS", Tag = "sms" } },
        };
        group.SelectionChanged += (_, _) => changes++;
        await app.Show(group);
        group.SelectedValues = ["email", "Push"];
        CollectionAssert.AreEqual((string[])["email", "Push"], group.SelectedValues.ToArray());
        Assert.AreEqual(0, changes, "A new list is not a change by a person");
        ((CheckBox)group.Children[2]).IsChecked = true;
        Assert.AreEqual(1, changes);
        CollectionAssert.AreEqual((string[])["email", "Push", "sms"], group.SelectedValues.ToArray());
        Assert.AreEqual("Notifications", Peer(group).GetName());
        Assert.AreEqual(AutomationControlType.Group, Peer(group).GetAutomationControlType());

        group.Error = "Choose one.";
        await Ui.Settle();
        Assert.IsTrue(group.Descendants().OfType<TextBlock>().Any(text => text.Text == "Choose one."));
        Assert.AreEqual(Visibility.Visible, CfTemplate.GetGroupErrorVisibility(group.Children[0]));
    }, style);

    [TestMethod]
    public Task Checkbox_group_columns() => Ui.Run(async app =>
    {
        var group = new CfCheckboxGroup { Width = 400, MinColumnWidth = 160 };
        for (var index = 0; index < 4; index++) group.Children.Add(new CheckBox { Content = $"{index}" });
        await app.Show(group);
        var places = group.Children.Select(child => child.TransformToVisual(group).TransformPoint(default)).ToArray();
        Assert.AreEqual(places[0].Y, places[1].Y);
        Assert.IsGreaterThan(places[0].X, places[1].X);
        Assert.IsGreaterThan(places[0].Y, places[2].Y);
        Assert.AreEqual(places[0].X, places[2].X);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Segmented_control(CfStyle style) => Ui.Run(async app =>
    {
        var control = new CfSegmentedControl
        {
            Header = "View",
            Children = { new RadioButton { Content = "List" }, new RadioButton { Content = "Board" }, new RadioButton { Content = "Calendar", IsEnabled = false } },
        };
        await app.Show(control);
        control.SelectedValue = "Board";
        Assert.AreEqual("Board", control.SelectedValue);
        CollectionAssert.AreEqual((bool[])[false, true, false], control.Children.Cast<Control>().Select(child => child.IsTabStop).ToArray());
        var changes = 0;
        control.SelectionChanged += (_, _) => changes++;
        ((ISelectionItemProvider)Peer(control.Children[0]).GetPattern(PatternInterface.SelectionItem)).Select();
        await Ui.Settle();
        Assert.AreEqual("List", control.SelectedValue);
        Assert.AreEqual(1, changes);
        CollectionAssert.AreEqual((bool[])[true, false, false], control.Children.Cast<Control>().Select(child => child.IsTabStop).ToArray());

        control.Width = 420;
        control.IsFullWidth = true;
        await Ui.Settle();
        Assert.AreEqual(control.Children[0].ActualSize.X, control.Children[1].ActualSize.X, 0.6);
        Assert.IsGreaterThan(130, control.Children[0].ActualSize.X);
    }, style);

    [TestMethod]
    public Task Toggle_group() => Ui.Run(async app =>
    {
        var group = new CfToggleGroup { Header = "Range", Children = { new ToggleButton { Content = "Day" }, new ToggleButton { Content = "Week" } } };
        await app.Show(group);
        var (day, week) = ((ToggleButton)group.Children[0], (ToggleButton)group.Children[1]);
        day.IsChecked = true;
        week.IsChecked = true;
        CollectionAssert.AreEqual((string[])["Week"], group.SelectedValues.ToArray());
        week.IsChecked = false;
        Assert.AreEqual(0, group.SelectedValues.Count);
        group.IsMultiple = true;
        day.IsChecked = true;
        week.IsChecked = true;
        Assert.AreEqual(2, group.SelectedValues.Count);
        Assert.AreEqual(AutomationControlType.ToolBar, Peer(group).GetAutomationControlType());
        Assert.AreEqual("Range", Peer(group).GetName());
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Group_sizes(CfStyle style) => Ui.Run(async app =>
    {
        double last = 0;
        foreach (var size in (CfSize[])[CfSize.Xs, CfSize.Sm, CfSize.Md, CfSize.Lg])
        {
            var group = await app.Show(new CfToggleGroup { Size = size, Children = { new ToggleButton { Content = "Day" } } });
            Assert.IsGreaterThan(last, group.Children[0].ActualSize.Y, $"{size}");
            last = group.Children[0].ActualSize.Y;
        }
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Radio_buttons(CfStyle style) => Ui.Run(async app =>
    {
        var group = new RadioButtons { Header = "Plan", Error = "Choose a plan." };
        group.Items.Add(new RadioButton { Content = "Starter", Description = "For one person." });
        group.Items.Add(new RadioButton { Content = "Pro" });
        group.Items.Add(new RadioButton { Content = "Team" });
        await app.Show(group);
        var radios = group.Descendants().OfType<RadioButton>().ToArray();
        Assert.AreEqual(3, radios.Length);
        Assert.IsGreaterThan(radios[1].ActualHeight + 8, radios[0].ActualHeight, "A row without a description is lower");
        double Top(int index) => radios[index].TransformToVisual(group).TransformPoint(default).Y;
        Assert.IsLessThan(Top(1) - Top(0), Top(2) - Top(1));
        Assert.IsTrue(group.Descendants().OfType<TextBlock>().Any(text => text.Text == "Choose a plan."));
        group.SelectedIndex = 1;
        await Ui.Settle();
        Assert.IsTrue(radios[1].IsChecked);
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task List_item(CfStyle style) => Ui.Run(async app =>
    {
        var plain = new CfListItem { Label = "Add lamp" };
        var time = new CfListItem { Label = "Open scene", Trailing = "14:00" };
        var list = await app.Show(new ListView { Width = 300, Items = { plain, time } });
        var rows = list.Items.Select(item => (ListViewItem)list.ContainerFromItem(item)).ToArray();
        Assert.AreEqual(rows[0].ActualHeight, rows[1].ActualHeight, 0.6, "The trailing text does not make the row higher");
        Assert.AreEqual("Open scene, 14:00", Peer(time).GetName());
        Assert.AreEqual("Open scene, 14:00", Peer(rows[1]).GetName());
        time.Trailing = "15:00";
        Assert.AreEqual("Open scene, 15:00", Peer(rows[1]).GetName());
        list.SelectedIndex = 1;
        await Ui.Settle();
        if (style == CfStyle.Cofob) Assert.AreEqual(app.Token("Accent"), time.Part<TextBlock>("Label").Foreground.Color());
    }, style);

    /// <summary>The name of the item has the names of the icon and of the content at the end, also after a change.</summary>
    [TestMethod]
    public Task List_item_with_an_icon_and_marks() => Ui.Run(async app =>
    {
        var status = new FontIcon { Glyph = "\uE73E" };
        var badge = new CfBadge { Content = "2" };
        AutomationProperties.SetName(status, "Sent");
        AutomationProperties.SetName(badge, "2 new messages");
        var item = new CfListItem { Label = "Mira", Description = "The mirror is broken", Meta = "14:00", MetaIcon = status, Trailing = badge, Highlight = "mir" };
        var list = await app.Show(new ListView { Width = 300, Items = { item } });
        var row = (ListViewItem)list.ContainerFromItem(item);
        Assert.AreEqual("Mira, The mirror is broken, Sent, 14:00, 2 new messages", Peer(row).GetName());
        AutomationProperties.SetName(status, "Read");
        Assert.AreEqual("Mira, The mirror is broken, Read, 14:00, 2 new messages", Peer(row).GetName());
        Assert.HasCount(1, item.Part<TextBlock>("Label").TextHighlighters);
        Assert.HasCount(1, item.Part<TextBlock>("Description").TextHighlighters);
        Assert.IsGreaterThan(0, status.ActualWidth);
    });

    [TestMethod]
    public Task Combobox_search() => Ui.Run(async app =>
    {
        var field = await app.Show(Cities());
        Assert.AreEqual(4, field.Results.Count);
        field.Text = "to";
        CollectionAssert.AreEqual((string[])["Tokyo"], Labels(field));
        field.Text = "GERMANY";
        CollectionAssert.AreEqual((string[])["Berlin"], Labels(field), "The description is searched too");
        field.Text = "xyz";
        Assert.AreEqual(0, field.Results.Count);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Combobox_one_value(CfStyle style) => Ui.Run(async app =>
    {
        var field = await app.Show(Cities());
        var changes = 0;
        field.SelectionChanged += (_, _) => changes++;
        var peer = Peer(field);
        Assert.AreEqual((AutomationControlType.ComboBox, "City"), (peer.GetAutomationControlType(), peer.GetName()));
        var expand = (IExpandCollapseProvider)peer.GetPattern(PatternInterface.ExpandCollapse);
        expand.Expand();
        await Ui.Settle();
        Assert.AreEqual(ExpandCollapseState.Expanded, expand.ExpandCollapseState);
        field.Choose(field.Options[3]);
        Assert.AreEqual("", field.SelectedValue, "A disabled option cannot be selected");
        field.Choose(field.Options[2]);
        await Ui.Settle();
        Assert.AreEqual(("tyo", "Tokyo", 1), (field.SelectedValue, field.Text, changes));
        Assert.AreEqual(ExpandCollapseState.Collapsed, expand.ExpandCollapseState);
        Assert.AreEqual(4, field.Results.Count, "The text of the selection is not a search");
    }, style);

    [TestMethod]
    public Task Combobox_several_values() => Ui.Run(async app =>
    {
        var field = Cities();
        field.IsMultiple = true;
        await app.Show(field);
        field.Choose(field.Options[0]);
        field.Choose(field.Options[2]);
        await Ui.Settle();
        CollectionAssert.AreEqual((string[])["tll", "tyo"], field.SelectedValues.ToArray());
        var chips = field.Descendants().OfType<CfChip>().ToArray();
        CollectionAssert.AreEqual((string[])["Tallinn", "Tokyo"], chips.Select(chip => chip.Text).ToArray());
        Assert.AreEqual("Remove Tallinn", AutomationProperties.GetName(chips[0].Button!));
        Ui.Click(chips[0].Button!);
        await Ui.Settle();
        CollectionAssert.AreEqual((string[])["tyo"], field.SelectedValues.ToArray());
        field.Choose(field.Options[2]);
        Assert.AreEqual(0, field.SelectedValues.Count, "The second choice removes the value");
    });

    [TestMethod]
    public Task Combobox_loads_options() => Ui.Run(async app =>
    {
        var queries = new List<string>();
        var field = new CfCombobox { Header = "City", Width = 300 };
        field.LoadOptions = (query, _) =>
        {
            queries.Add(query);
            return query == "bad" ? throw new InvalidOperationException()
                : Task.FromResult<IReadOnlyList<CfOption>>(new[] { new CfOption { Value = query, Label = query.ToUpperInvariant() } });
        };
        await app.Show(field);
        var input = field.Part<TextBox>("Input");
        input.Text = "t";
        await Task.Delay(50);
        input.Text = "ta";
        await Task.Delay(600);
        CollectionAssert.AreEqual((string[])["ta"], queries, "Only the last text is searched");
        CollectionAssert.AreEqual((string[])["TA"], Labels(field));
        input.Text = "bad";
        await Task.Delay(600);
        Assert.AreEqual(0, field.Results.Count);
        Assert.AreEqual("Could not load the options", field.EmptyText);
        field.IsOpen = false;
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Tags(CfStyle style) => Ui.Run(async app =>
    {
        var changes = 0;
        var field = new CfTagsInput { Header = "Tags", Width = 300, Max = 3, Values = ["one"], Validate = value => value == "bad" ? "bad is not valid." : null };
        field.ValuesChanged += (_, _) => changes++;
        await app.Show(field);
        field.Paste("two, two\nthree");
        await Ui.Settle();
        CollectionAssert.AreEqual((string[])["one", "two", "three"], field.Values.ToArray());
        Assert.IsGreaterThan(0, changes);
        Assert.AreEqual(3, field.Descendants().OfType<CfChip>().Count());
        Assert.AreEqual((2, 3), (Peer(field.Descendants().OfType<CfChip>().ElementAt(1)).GetPositionInSet(), Peer(field.Descendants().OfType<CfChip>().First()).GetSizeOfSet()));

        // One pasted value is still text that a person can edit.
        field.Paste("four");
        Assert.AreEqual("four", field.Part<TextBox>("Input").Text);
        field.Commit();
        await Ui.Settle();
        Assert.AreEqual(3, field.Values.Count);
        Assert.AreEqual("Add no more than 3.", field.Descendants().OfType<CfFieldFrame>().Single().Error);

        field.Values = ["one"];
        field.Part<TextBox>("Input").Text = "";
        field.Paste("bad");
        field.Commit();
        await Ui.Settle();
        Assert.AreEqual(1, field.Values.Count);
        Assert.AreEqual("bad is not valid.", field.Descendants().OfType<CfFieldFrame>().Single().Error);
        Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(field.Part<TextBox>("Input")));
    }, style);

    [TestMethod]
    public Task Read_only_tags_cannot_be_removed() => Ui.Run(async app =>
    {
        var field = await app.Show(new CfTagsInput { Values = ["one"], IsReadOnly = true });
        Assert.IsFalse(field.Descendants().OfType<CfChip>().Single().IsEnabled);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Required_groups_in_a_form(CfStyle style) => Ui.Run(async app =>
    {
        var group = new CfCheckboxGroup { Header = "Toppings", IsRequired = true, Children = { new CheckBox { Content = "Cheese" } } };
        var tags = new CfTagsInput { Header = "Skills", IsRequired = true };
        Assert.IsTrue(((ICfField)group).IsEmpty);
        Assert.IsTrue(((ICfField)tags).IsEmpty);
        await app.Show(new StackPanel { Children = { group, tags } });
        ((CheckBox)group.Children[0]).IsChecked = true;
        tags.Values = ["C#"];
        Assert.IsFalse(((ICfField)group).IsEmpty);
        Assert.IsFalse(((ICfField)tags).IsEmpty);
    }, style);
}
