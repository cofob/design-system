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
        foreach (var size in Enum.GetValues<CfSize>())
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
}
