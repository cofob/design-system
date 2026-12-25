using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Messenger.UI;

/// <summary>Signs of the font Segoe Fluent Icons.</summary>
static class Icons
{
    public const string Add = "\uE710";
    public const string AddPerson = "\uE8FA";
    public const string Archive = "\uE7B8";
    public const string Attach = "\uE723";
    public const string Bell = "\uEA8F";
    public const string BellOff = "\uE7ED";
    public const string Close = "\uE711";
    public const string Copy = "\uE8C8";
    public const string Delete = "\uE74D";
    public const string Down = "\uE70D";
    public const string Edit = "\uE70F";
    public const string Error = "\uE783";
    public const string File = "\uE8A5";
    public const string Folder = "\uE8B7";
    public const string Forward = "\uE89C";
    public const string Info = "\uE946";
    public const string Link = "\uE71B";
    public const string Mail = "\uE715";
    public const string MailOpen = "\uE8C3";
    public const string Microphone = "\uE720";
    public const string More = "\uE712";
    public const string Person = "\uE77B";
    public const string Photo = "\uE8B9";
    public const string Pin = "\uE718";
    public const string Place = "\uE707";
    public const string Poll = "\uE9D5";
    public const string Read = "\uE73E\uE73E";
    public const string Remove = "\uE738";
    public const string Reply = "\uE97A";
    public const string Retry = "\uE72C";
    public const string Search = "\uE721";
    public const string Select = "\uE762";
    public const string Sending = "\uE823";
    public const string Sent = "\uE73E";
    public const string Settings = "\uE713";
    public const string Smile = "\uE76E";
    public const string Text = "\uE8D2";
    public const string Unpin = "\uE77A";
    public const string Up = "\uE70E";

    /// <summary>An icon with a name for assistive technology, or an icon next to its text.</summary>
    public static FontIcon Create(string glyph, string name = "", double size = 16)
    {
        var icon = new FontIcon { Glyph = glyph, FontSize = size };
        if (name.Length > 0)
        {
            AutomationProperties.SetName(icon, name);
            ToolTipService.SetToolTip(icon, name);
        }
        else
        {
            AutomationProperties.SetAccessibilityView(icon, AccessibilityView.Raw);
        }
        return icon;
    }
}
