using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>A panel for each role.</summary>
static class RoleParts
{
    /// <summary>What each role can do.</summary>
    public static CfGrid Rights(Access access) => Panels(role =>
    {
        CfListItem[] items = [.. Enum.GetValues<Permission>().Where(own => access.Allows(role, own)).Select(own => new CfListItem { Label = own.Text().Label })];
        return items.Length == 0 ? Parts.Text("No rights", CfTone.Muted, CfSize.Md) : List($"Rights of {role}", items);
    });

    /// <summary>Who has each role.</summary>
    public static CfGrid Members(IReadOnlyList<Member> members) => Panels(role =>
    {
        CfListItem[] items =
        [
            .. members.Where(member => member.Role == role).Select(member => member.Name).Order(StringComparer.CurrentCultureIgnoreCase)
                .Select(name => new CfListItem { Label = name, Leading = Parts.Avatar(name) }),
        ];
        return items.Length == 0 ? null : List($"Members with the role {role}", items);
    });

    static CfGrid Panels(Func<Role, UIElement?> create)
    {
        var grid = new CfGrid { Columns = 2, MinColumnWidth = 432 };
        foreach (var role in Enum.GetValues<Role>()) if (create(role) is { } content) grid.Children.Add(Parts.Panel($"{role}", content));
        return grid;
    }

    static ListView List(string name, CfListItem[] items)
    {
        var list = new ListView();
        Cf.SetListVariant(list, CfListVariant.Plain);
        AutomationProperties.SetName(list, name);
        foreach (var item in items) list.Items.Add(item);
        return list;
    }
}
