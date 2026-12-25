using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;

namespace Cofob.DesignSystem;

/// <summary>Messages for assistive technology that do not move the focus.</summary>
static class CfAnnounce
{
    /// <summary>Reads a text aloud after the current speech. A new text replaces an old one that waits.</summary>
    public static void Say(FrameworkElement element, string text, string activity)
    {
        if (text.Length == 0 || !AutomationPeer.ListenerExists(AutomationEvents.LiveRegionChanged)) return;
        FrameworkElementAutomationPeer.CreatePeerForElement(element)?.RaiseNotificationEvent(
            AutomationNotificationKind.ActionCompleted, AutomationNotificationProcessing.MostRecent, text, activity);
    }
}
