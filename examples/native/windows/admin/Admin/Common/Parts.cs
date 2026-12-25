using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>Small elements that more than one page uses.</summary>
static class Parts
{
    public static Button Button(string text, Action click, CfVariant variant = CfVariant.Primary, CfSize size = CfSize.Md)
    {
        var button = new Button { Content = text, Variant = variant, Size = size };
        button.Click += (_, _) => click();
        return button;
    }

    /// <summary>A button with an icon. Its name is also its tooltip.</summary>
    public static Button IconButton(string glyph, string name, Action click, CfSize size = CfSize.Sm)
    {
        var button = new Button { Content = new FontIcon { Glyph = glyph }, IsIconOnly = true, Variant = CfVariant.Ghost, Size = size };
        AutomationProperties.SetName(button, name);
        ToolTipService.SetToolTip(button, name);
        button.Click += (_, _) => click();
        return button;
    }

    /// <summary>A link to a page of the app.</summary>
    public static HyperlinkButton Link(Session session, string text, string address)
    {
        var link = new HyperlinkButton { Content = text };
        link.Click += (_, _) => session.Navigator.Go(address);
        return link;
    }

    public static MenuFlyoutItem MenuItem(string text, Action click, bool isEnabled = true)
    {
        var item = new MenuFlyoutItem { Text = text, IsEnabled = isEnabled };
        item.Click += (_, _) => click();
        return item;
    }

    public static TextBlock Text(string text, CfTone tone = CfTone.Default, CfSize size = CfSize.Sm) =>
        new() { Text = text, Tone = tone, Size = size, TextWrapping = TextWrapping.Wrap };

    public static TextBlock Heading(string text, int level = 2) =>
        new() { Text = text, Heading = level, HeadingSize = CfHeadingSize.Sm, TextWrapping = TextWrapping.Wrap };

    /// <summary>The first letters of a name. The name is next to it, so assistive technology does not read it.</summary>
    public static PersonPicture Avatar(string name, bool isOnline = false)
    {
        var avatar = new PersonPicture { DisplayName = name, Size = CfSize.Sm };
        if (isOnline) avatar.Badge = true;
        AutomationProperties.SetAccessibilityView(avatar, AccessibilityView.Raw);
        return avatar;
    }

    /// <summary>A card with a heading.</summary>
    public static CfCard Panel(string title, UIElement content, UIElement? action = null, string description = "")
    {
        var texts = new StackPanel { Gap = CfGap.Xs, Children = { Heading(title) } };
        if (description.Length > 0) texts.Children.Add(Text(description, CfTone.Muted));
        var header = new CfInline { Justify = CfJustify.Between, IsWrapping = false, Children = { texts } };
        if (action is not null) header.Children.Add(action);
        var card = new CfCard { Content = new StackPanel { Gap = CfGap.Md, Children = { header, content } } };
        AutomationProperties.SetName(card, title);
        return card;
    }

    /// <summary>A value of a list with a button that copies it.</summary>
    public static CfDescription Code(string term, string value) => new() { Term = term, Content = new CfCode { Text = value, Copyable = CfCopyable.Button } };

    public static CfOption Option(string value) => new() { Value = value, Label = value };

    /// <summary>The selected value of a filter, or empty text for the first entry, which is all.</summary>
    public static void Fill<T>(ComboBox box, string all) where T : struct, Enum
    {
        box.Items.Add(new ComboBoxItem { Content = all, Tag = "" });
        foreach (var value in Enum.GetValues<T>()) box.Items.Add(new ComboBoxItem { Content = $"{value}", Tag = $"{value}" });
    }

    public static string ValueOf(ComboBox box) => (box.SelectedItem as FrameworkElement)?.Tag as string ?? "";

    public static void Select(ComboBox box, string value)
    {
        var index = box.Items.OfType<FrameworkElement>().ToList().FindIndex(item => item.Tag as string == value);
        if (box.SelectedIndex != Math.Max(0, index)) box.SelectedIndex = Math.Max(0, index);
    }
}
