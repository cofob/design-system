using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.Messenger.UI;

/// <summary>Small elements that more than one view uses.</summary>
static class Parts
{
    /// <summary>A button with an icon. Its name is also its tooltip.</summary>
    public static Button IconButton(string glyph, string name, Action click, CfSize size = CfSize.Sm)
    {
        var button = new Button { Content = new FontIcon { Glyph = glyph }, IsIconOnly = true, Variant = CfVariant.Ghost, Size = size };
        AutomationProperties.SetName(button, name);
        ToolTipService.SetToolTip(button, name);
        button.Click += (_, _) => click();
        return button;
    }

    public static MenuFlyoutItem MenuItem(string text, string glyph, Action click)
    {
        var item = new MenuFlyoutItem { Text = text };
        if (glyph.Length > 0) item.Icon = new FontIcon { Glyph = glyph };
        item.Click += (_, _) => click();
        return item;
    }

    public static MenuFlyoutItem DeleteItem(Action click)
    {
        var item = MenuItem("Delete", Icons.Delete, click);
        Cf.SetTone(item, CfTone.Danger);
        return item;
    }

    /// <summary>A picture or the first letters. The name of the chat is next to it, so assistive technology does not read it.</summary>
    public static PersonPicture Avatar(string name, ImageSource? picture = null, bool isOnline = false, CfSize size = CfSize.Md)
    {
        var avatar = new PersonPicture { DisplayName = name, ProfilePicture = picture, Size = size };
        if (isOnline) avatar.Badge = true;
        AutomationProperties.SetAccessibilityView(avatar, AccessibilityView.Raw);
        return avatar;
    }

    public static PersonPicture Avatar(Person person) => Avatar(person.Name, null, person.IsOnline && person.Id != People.Me, CfSize.Sm);

    public static PersonPicture Avatar(Chat chat, Files files, CfSize size) => Avatar(chat.Title, files.Picture(chat.Image, 128), IsOnline(chat), size);

    public static bool IsOnline(Chat chat) => chat.Kind == ChatKind.Person && People.Find(chat.Members.FirstOrDefault()?.Id)?.IsOnline == true;

    public static TextBlock Heading(string text, int level = 3, CfHeadingSize size = CfHeadingSize.Sm) =>
        new() { Text = text, Heading = level, HeadingSize = size, TextWrapping = TextWrapping.Wrap };
}
