using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;

namespace Cofob.DesignSystem;

/// <summary>Messages for assistive technology that do not move the focus.</summary>
static class CfAnnounce
{
    /// <summary>Reads a text aloud after the current speech. A new text replaces an old one that waits. An important text comes first.</summary>
    public static void Say(FrameworkElement element, string text, string activity, bool isImportant = false)
    {
        if (text.Length == 0 || !AutomationPeer.ListenerExists(AutomationEvents.LiveRegionChanged)) return;
        FrameworkElementAutomationPeer.CreatePeerForElement(element)?.RaiseNotificationEvent(
            AutomationNotificationKind.ActionCompleted,
            isImportant ? AutomationNotificationProcessing.ImportantMostRecent : AutomationNotificationProcessing.MostRecent,
            text,
            activity);
    }
}
