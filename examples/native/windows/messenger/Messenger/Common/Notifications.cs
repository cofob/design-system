using Microsoft.Windows.AppNotifications;
using Microsoft.Windows.AppNotifications.Builder;

namespace Cofob.Messenger.UI;

/// <summary>Notifications of Windows. An app with its own copy of the Windows App SDK can be without them.</summary>
static class Notifications
{
    static bool isRegistered;

    public static bool IsAvailable { get; } = AppNotificationManager.IsSupported();

    /// <summary>The action gets the key of the chat when a person presses a notification. It runs on another thread.</summary>
    public static void Register(Action<string> open)
    {
        if (!IsAvailable) return;
        AppNotificationManager.Default.NotificationInvoked += (_, args) =>
        {
            if (args.Arguments.TryGetValue("chat", out var chat)) open(chat);
        };
        AppNotificationManager.Default.Register();
        isRegistered = true;
    }

    public static void Show(string chat, string title, string text)
    {
        if (isRegistered) AppNotificationManager.Default.Show(new AppNotificationBuilder().AddArgument("chat", chat).AddText(title).AddText(text).BuildNotification());
    }

    public static void Unregister()
    {
        if (isRegistered) AppNotificationManager.Default.Unregister();
    }
}
