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
        Assert.AreEqual(Visibility.Visible, field.Part<ContentPresenter>("Trailing").Visibility);
        Assert.AreEqual(Visibility.Collapsed, field.Part<ContentPresenter>("Leading").Visibility);
        field.Leading = "€";
        await Ui.Settle();
        Assert.AreEqual(Visibility.Visible, field.Part<ContentPresenter>("Leading").Visibility);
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
}
