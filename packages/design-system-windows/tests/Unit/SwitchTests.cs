using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem.Tests;

[TestClass]
public class SwitchTests
{
    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Starts_in_the_on_state(CfStyle style) => Ui.Run(async app =>
    {
        var toggle = await app.Show(new ToggleSwitch { Header = "Daily backup", IsOn = true });
        var peer = FrameworkElementAutomationPeer.CreatePeerForElement(toggle);
        Assert.AreEqual("Daily backup", peer.GetName());
        var pattern = (IToggleProvider)peer.GetPattern(PatternInterface.Toggle);
        Assert.AreEqual(ToggleState.On, pattern.ToggleState);
        pattern.Toggle();
        Assert.IsFalse(toggle.IsOn);
    }, style);

    [TestMethod]
    public Task Thumb_moves_by_the_travel_of_the_size() => Ui.Run(async app =>
    {
        foreach (var density in Enum.GetValues<CfDensity>())
        {
            app.Theme.Density = density;
            foreach (var size in (CfSize[])[CfSize.Sm, CfSize.Md, CfSize.Lg])
            {
                var toggle = await app.Show(new ToggleSwitch { Header = "Backup", IsOn = true, Size = size });
                await Task.Delay(250);
                var on = Position(toggle);
                toggle.IsOn = false;
                await Task.Delay(400);
                Assert.AreEqual(app.Number($"CfSwitchTravel{size}"), on - Position(toggle), 0.6, $"{size} {density}");
                app.Root.Children.Clear();
            }
        }

        static double Position(ToggleSwitch toggle) =>
            toggle.Part<Grid>("SwitchKnob").TransformToVisual(toggle).TransformPoint(new(0, 0)).X;
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Description_and_error(CfStyle style) => Ui.Run(async app =>
    {
        var toggle = await app.Show(new ToggleSwitch { Header = "Daily backup", Description = "Runs at 03:00." });
        toggle.Error = "Connect a disk.";
        await Ui.Settle();
        var described = AutomationProperties.GetDescribedBy(toggle).Cast<CfFieldMessage>().Select(message => message.Content);
        CollectionAssert.AreEquivalent(new[] { "Runs at 03:00.", "Connect a disk." }, described.ToArray());
        Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(toggle));
    }, style);
}
