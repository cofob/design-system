using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class FieldTests
{
    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Error_replaces_the_hint(CfStyle style) => Ui.Run(async app =>
    {
        var field = await app.Show(new TextBox { Header = "Website", Description = "Your site." });
        var message = field.Descendants().OfType<CfFieldMessage>().Single();
        Assert.AreEqual("Your site.", message.Content);
        Assert.IsTrue(AutomationProperties.GetIsDataValidForForm(field));

        field.Error = "Enter a full URL.";
        await Ui.Settle();
        Assert.AreEqual("Enter a full URL.", message.Content);
        Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(field));
        Assert.AreEqual(AutomationLiveSetting.Assertive, AutomationProperties.GetLiveSetting(message));
        CollectionAssert.Contains(AutomationProperties.GetDescribedBy(field).ToArray(), message);
        var text = message.Descendants().OfType<TextBlock>().Single();
        Assert.AreEqual(app.Token("Danger"), text.Foreground.Color());

        field.Error = "";
        await Ui.Settle();
        Assert.AreEqual("Your site.", message.Content);
        Assert.IsTrue(AutomationProperties.GetIsDataValidForForm(field));
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Sizes(CfStyle style) => Ui.Run(async app =>
    {
        foreach (var size in (CfSize[])[CfSize.Sm, CfSize.Md, CfSize.Lg])
        {
            var field = await app.Show(new TextBox { Size = size });
            Assert.AreEqual(app.Number($"CfControlHeight{size}"), field.ActualHeight, 0.6, $"{size}");
        }
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Leading_and_trailing_content(CfStyle style) => Ui.Run(async app =>
    {
        var field = await app.Show(new TextBox { Trailing = "EUR", Width = 290 });
        Assert.AreEqual(Visibility.Visible, field.Part<Grid>("TrailingArea").Visibility);
        Assert.AreEqual(Visibility.Collapsed, field.Part<Grid>("LeadingArea").Visibility);
        field.Leading = "€";
        await Ui.Settle();
        Assert.AreEqual(Visibility.Visible, field.Part<Grid>("LeadingArea").Visibility);
    }, style);

    [TestMethod]
    public Task Required() => Ui.Run(async app =>
    {
        var field = await app.Show(new TextBox { Header = "Email", IsRequired = true });
        Assert.IsTrue(AutomationProperties.GetIsRequiredForForm(field));
        Assert.IsTrue(field.Descendants().OfType<TextBlock>().Any(text => text is { Text: "*", Visibility: Visibility.Visible }));
        Assert.AreEqual("Email", FrameworkElementAutomationPeer.CreatePeerForElement(field).GetName());
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Character_counter_announces_the_last_tenth(CfStyle style) => Ui.Run(async app =>
    {
        CfCharacterCounter.Pause = TimeSpan.FromMilliseconds(100);
        var field = await app.Show(new TextBox { Header = "Title", MaxLength = 20, ShowCount = true, Width = 200 });
        var count = field.Part<TextBlock>("Count");
        var counter = field.Descendants().OfType<CfCharacterCounter>().Single();
        Assert.AreEqual(("0/20", Visibility.Visible), (count.Text, count.Visibility));

        field.Text = "Seventeen letters";
        await Task.Delay(300);
        Assert.AreEqual("17/20", count.Text);
        Assert.AreEqual("", counter.Announced);
        field.Text = "Eighteen letters..";
        await Task.Delay(300);
        Assert.AreEqual("Characters left: 2", counter.Announced);

        field.ShowCount = false;
        Assert.AreEqual(Visibility.Collapsed, count.Visibility);
    }, style);

    [TestMethod]
    public Task Rows_set_the_height_of_a_text_area() => Ui.Run(async app =>
    {
        var area = await app.Show(new TextBox { Rows = 2, Width = 200 });
        Assert.IsTrue(area.AcceptsReturn);
        Assert.AreEqual(app.Number("CfTextareaHeightMd"), area.ActualHeight, 1);
        area.Rows = 10;
        await Ui.Settle();
        var padding = (Thickness)app.Resources["CfTextareaPaddingMd"];
        Assert.AreEqual(10 * app.Number("CfLineMd") + padding.Top + padding.Bottom + 2, area.ActualHeight, 1);

        // A text area without MaxRows keeps its height.
        area.Rows = 2;
        area.Text = string.Join('\r', Enumerable.Repeat("Line", 20));
        await Ui.Settle();
        Assert.AreEqual(app.Number("CfTextareaHeightMd"), area.ActualHeight, 1);
        area.MaxRows = 6;
        await Ui.Settle();
        Assert.AreEqual(6 * app.Number("CfLineMd") + padding.Top + padding.Bottom + 2, area.ActualHeight, 1);
        area.Text = "";
        await Ui.Settle();
        Assert.AreEqual(2 * app.Number("CfLineMd") + padding.Top + padding.Bottom + 2, area.ActualHeight, 1);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task All_fields_have_the_same_frame(CfStyle style) => Ui.Run(async app =>
    {
        foreach (var make in (Func<Control>[])
        [
            () => new TextBox { Header = "Name" }, () => new PasswordBox { Header = "Name" }, () => new AutoSuggestBox { Header = "Name" },
            () => new NumberBox { Header = "Name" }, () => new ComboBox { Header = "Name" },
            () => new CalendarDatePicker { Header = "Name" }, () => new TimePicker { Header = "Name" },
        ])
        {
            foreach (var size in (CfSize[])[CfSize.Sm, CfSize.Md, CfSize.Lg])
            {
                var field = make();
                (field.Size, field.Error, field.IsRequired, field.Width) = (size, "Enter a value.", true, 240);
                await app.Show(field);
                var name = $"{field.GetType().Name} {size}";
                Assert.AreEqual(app.Number($"CfControlHeight{size}"), field.Part<Grid>("Box").ActualHeight, 0.6, name);
                Assert.AreEqual(Visibility.Visible, field.Part<Border>("ErrorBorder").Visibility, name);
                Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(field), name);
                Assert.IsTrue(AutomationProperties.GetIsRequiredForForm(field), name);
                Assert.IsTrue(field.Descendants().OfType<CfFieldMessage>().Any(message => message is { Content: "Enter a value.", Visibility: Visibility.Visible }), name);
                app.Root.Children.Clear();
            }
        }
    }, style);

    [TestMethod]
    public Task Reveal_button_shows_the_password() => Ui.Run(async app =>
    {
        var field = await app.Show(new PasswordBox { Header = "API key", Password = "example", RevealLabel = "Show API key" });
        var button = field.Descendants().OfType<CfRevealButton>().Single();
        Assert.AreEqual("Show API key", AutomationProperties.GetName(button));
        Assert.AreEqual(PasswordRevealMode.Hidden, field.PasswordRevealMode);
        button.IsChecked = true;
        Assert.AreEqual(PasswordRevealMode.Visible, field.PasswordRevealMode);
        button.IsChecked = false;
        Assert.AreEqual(PasswordRevealMode.Hidden, field.PasswordRevealMode);
    });

    [TestMethod]
    public Task Field_describes_its_control() => Ui.Run(async app =>
    {
        var input = new NumberBox { Value = 12, SpinButtonPlacementMode = NumberBoxSpinButtonPlacementMode.Hidden };
        var field = await app.Show(new CfField { Header = "Guests", Content = input, IsRequired = true });
        Assert.AreEqual("Guests", AutomationProperties.GetName(input));
        Assert.IsTrue(AutomationProperties.GetIsRequiredForForm(input));
        Assert.HasCount(1, AutomationProperties.GetDescribedBy(input));
        field.Error = "Enter a number from 1 to 8.";
        Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(input));
        Assert.AreEqual(Visibility.Visible, input.Part<Border>("ErrorBorder").Visibility);
        field.Error = "";
        Assert.IsTrue(AutomationProperties.GetIsDataValidForForm(input));
    });

    [TestMethod]
    public Task Field_layout_puts_the_labels_at_the_side_if_it_is_wide() => Ui.Run(async app =>
    {
        var (name, check) = (new TextBox { Header = "Name" }, new CheckBox { Content = "Visible" });
        var inner = new TextBox { Header = "City" };
        var layout = await app.Show(new CfFieldLayout { Width = 480, Children = { name, check, new CfFieldset { Header = "Address", Children = { inner } } } });
        double Left(FrameworkElement element) => element.TransformToVisual(layout).TransformPoint(new(0, 0)).X;
        Assert.AreEqual(144 + app.Number("CfSpace3"), Left(name.Part<Grid>("Box")), 1);
        Assert.AreEqual(Left(name.Part<Grid>("Box")), Left(check), 1);
        Assert.AreEqual(Left(name.Part<Grid>("Box")), Left(inner.Part<Grid>("Box")), 1);
        Assert.AreEqual(app.Number("CfControlHeightMd"), name.ActualHeight, 0.6);

        layout.LabelWidth = 80;
        await Ui.Settle();
        Assert.AreEqual(80 + app.Number("CfSpace3"), Left(name.Part<Grid>("Box")), 1);
        layout.Width = 200;
        await Ui.Settle();
        Assert.AreEqual(0, Left(name.Part<Grid>("Box")), 1);
        Assert.IsGreaterThan(app.Number("CfControlHeightMd") + 10, name.ActualHeight);
    });

    [TestMethod]
    public Task Field_row_shares_the_width() => Ui.Run(async app =>
    {
        var (first, second) = (new TextBox(), new TextBox());
        var row = await app.Show(new CfFieldRow { Header = "Size", Width = 300, Children = { first, second } });
        Assert.AreEqual((300 - app.Number("CfSpace2")) / 2, first.ActualWidth, 0.6);
        Assert.AreEqual(first.ActualWidth, second.ActualWidth, 0.6);
        Assert.AreEqual("Size", FrameworkElementAutomationPeer.CreatePeerForElement(row).GetName());
        row.Error = "Too small.";
        Assert.AreEqual(Visibility.Visible, second.Part<Border>("ErrorBorder").Visibility);
    });

    [TestMethod]
    public Task Controls_keep_their_own_names() => Ui.Run(async app =>
    {
        var (first, second, text) = (new CheckBox { Content = "Read" }, new CheckBox { Content = "Accept" }, new TextBox());
        await app.Show(new CfFieldRow { Header = "Access", Children = { first } });
        Assert.AreEqual("Read", FrameworkElementAutomationPeer.CreatePeerForElement(first).GetName());
        await app.Show(new CfField { Header = "Terms", Content = second });
        Assert.AreEqual("Accept", FrameworkElementAutomationPeer.CreatePeerForElement(second).GetName());
        await app.Show(new CfField { Header = "Name", Content = text });
        Assert.AreEqual("Name", FrameworkElementAutomationPeer.CreatePeerForElement(text).GetName());
    });

    [TestMethod]
    public Task Fieldset_disables_its_fields() => Ui.Run(async app =>
    {
        var field = new TextBox();
        var set = await app.Show(new CfFieldset { Header = "Address", Children = { field } });
        set.IsEnabled = false;
        await Ui.Settle();
        Assert.IsFalse(field.IsEnabled);
        Assert.AreEqual("Address", FrameworkElementAutomationPeer.CreatePeerForElement(set).GetName());
    });

    [TestMethod]
    public Task Form_checks_the_required_fields() => Ui.Run(async app =>
    {
        var (name, plan, terms) = (new TextBox { Name = "Name", IsRequired = true }, new ComboBox { Name = "Plan", IsRequired = true, Items = { "Free" } }, new CheckBox { Name = "Terms", IsRequired = true });
        var submit = new Button { Content = "Join" };
        CfForm.SetIsSubmit(submit, true);
        var form = await app.Show(new CfForm { Summary = "Correct these fields", Children = { name, plan, terms, submit } });
        var submitted = 0;
        form.Submitted += (_, _) => submitted++;
        Ui.Click(submit);
        Assert.AreEqual(0, submitted);
        await Ui.Settle();
        foreach (var field in (Control[])[name, plan, terms]) Assert.AreEqual("Fill in this field.", field.Error);
        Assert.HasCount(3, form.Descendants().OfType<CfFormSummary>().Single().Descendants().OfType<HyperlinkButton>().ToArray());

        await Ui.Settle();
        (name.Text, plan.SelectedIndex, terms.IsChecked) = ("mira", 0, true);
        Ui.Click(submit);
        Assert.AreEqual(1, submitted);
        Assert.AreEqual("", name.Error);
        Assert.AreEqual(Visibility.Collapsed, form.Descendants().OfType<CfFormSummary>().Single().Visibility);

        form.Errors = new Dictionary<string, string> { ["Name"] = "This one is taken." };
        Assert.AreEqual("This one is taken.", name.Error);
        form.IsPending = true;
        Ui.Click(submit);
        Assert.AreEqual(1, submitted);
        form.IsPending = false;

        var answer = new TaskCompletionSource<bool>();
        form.Action = () => answer.Task;
        Ui.Click(submit);
        Assert.IsTrue(submit.IsLoading);
        Ui.Click(submit);
        Assert.AreEqual(2, submitted);
        answer.SetResult(true);
        await Ui.Settle();
        Assert.IsFalse(submit.IsLoading);
        Assert.IsFalse(form.IsPending);
    });

    [TestMethod]
    public Task Field_list_adds_and_removes_rows() => Ui.Run(async app =>
    {
        var items = new System.Collections.ObjectModel.ObservableCollection<object> { "Blog", "Code" };
        var template = (DataTemplate)Microsoft.UI.Xaml.Markup.XamlReader.Load("""
            <DataTemplate xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:cf="using:Cofob.DesignSystem">
                <cf:CfFieldListRow><TextBox Header="Name" Text="{Binding}" /><TextBox Header="Address" /></cf:CfFieldListRow>
            </DataTemplate>
            """);
        var list = await app.Show(new CfFieldList
        {
            Width = 700, ItemsSource = items, ItemTemplate = template, Max = 3, CreateItem = () => "New", ItemLabel = number => $"Link {number}",
        });
        CfFieldListRow[] Rows() => [.. list.Descendants().OfType<CfFieldListRow>()];
        Button Named(string name) => list.Descendants().OfType<Button>().Single(button => AutomationProperties.GetName(button) == name || button.Content as string == name);
        var first = Rows()[0];
        Assert.HasCount(2, Rows());
        Assert.AreEqual(first.Children[0].ActualOffset.Y, first.Children[1].ActualOffset.Y);
        Assert.IsGreaterThan(300, first.Children[1].ActualOffset.X);

        var other = new TextBox { Header = "Other address" };
        first.Children.Add(other);
        first.Children[1].Visibility = Visibility.Collapsed;
        await Ui.Settle();
        Assert.IsGreaterThan(300, other.ActualOffset.X, "It takes the column of the collapsed field");
        first.Children.Remove(other);
        first.Children[1].Visibility = Visibility.Visible;
        await Ui.Settle();

        Ui.Click(Named("Add"));
        await Ui.Settle();
        Assert.HasCount(3, Rows());
        Assert.AreSame(first, Rows()[0]);
        Assert.IsFalse(Named("Add").IsEnabled);
        Ui.Click(Named("Remove Link 1"));
        await Ui.Settle();
        CollectionAssert.AreEqual(new object[] { "Code", "New" }, items);
        Assert.IsTrue(Named("Add").IsEnabled);

        list.Width = 400;
        await Ui.Settle();
        Assert.IsGreaterThan(0, Rows()[0].Children[1].ActualOffset.Y);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Focus_is_visible(CfStyle style) => Ui.Run(async app =>
    {
        // The window of the tests does not take the focus, so the state is set.
        var field = await app.Show(new TextBox());
        VisualStateManager.GoToState(field, "Focused", false);
        await Ui.Settle();
        var frame = field.Descendants().OfType<CfFieldFrame>().Single();
        Assert.IsTrue(frame.IsFocusShown);
        Assert.AreEqual(style == CfStyle.Cofob ? Visibility.Visible : Visibility.Collapsed, field.Part<Border>("FocusRing").Visibility);
        var select = await app.Show(new ComboBox());
        VisualStateManager.GoToState(select, "Focused", false);
        await Ui.Settle();
        Assert.AreEqual(Visibility.Visible, select.Part<Border>("FocusRing").Visibility);
    }, style);

    /// <summary>A change of the theme style can give a field in the window a new template.</summary>
    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Content_of_a_field_moves_into_a_new_template(CfStyle style) => Ui.Run(async app =>
    {
        var (icon, button) = (new FontIcon { Glyph = "\uE721" }, new Button { Content = "Go" });
        var field = await app.Show(new TextBox { Header = "Search", Leading = icon, Trailing = button });
        var template = field.Template;
        for (var change = 0; change < 2; change++)
        {
            var old = field.Descendants().OfType<CfFieldFrame>().Single();
            field.Template = null;
            field.UpdateLayout();
            field.Template = template;
            await Ui.Settle();
            var frame = field.Descendants().OfType<CfFieldFrame>().Single();
            Assert.AreNotSame(old, frame);
            Assert.AreSame(icon, frame.Part<Viewbox>("LeadingIcon").Child);
            Assert.AreSame(button, frame.Part<ContentPresenter>("Trailing").Content);
            Assert.IsGreaterThan(0, button.ActualWidth);
        }

        // The frame has a template of its own, which also changes with the style of the theme.
        var last = field.Descendants().OfType<CfFieldFrame>().Single();
        var own = last.Template;
        last.Template = null;
        field.UpdateLayout();
        last.Template = own;
        await Ui.Settle();
        Assert.AreSame(icon, last.Part<Viewbox>("LeadingIcon").Child);
        Assert.AreSame(button, last.Part<ContentPresenter>("Trailing").Content);
        Assert.IsGreaterThan(0, button.ActualWidth);
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob, CfStyle.System)]
    [DataRow(CfStyle.System, CfStyle.Cofob)]
    public Task Fields_with_an_icon_keep_it_when_the_style_changes(CfStyle first, CfStyle second) => Ui.Run(async app =>
    {
        var icons = new[] { new FontIcon { Glyph = "\uE721" }, new FontIcon { Glyph = "\uE721" } };
        var search = new AutoSuggestBox { QueryIcon = icons[0], Width = 200 };
        var field = new TextBox { Leading = icons[1], Width = 200 };
        await app.Show(new StackPanel { Children = { search, field } });
        foreach (var style in (CfStyle[])[second, first])
        {
            app.Theme.Style = style;
            await Ui.Settle();
            foreach (var icon in icons) Assert.IsGreaterThan(0, icon.ActualWidth, $"{style}");
            Assert.AreSame(icons[1], field.Descendants().OfType<CfFieldFrame>().Single().Part<Viewbox>("LeadingIcon").Child);
        }
    }, first);
}
