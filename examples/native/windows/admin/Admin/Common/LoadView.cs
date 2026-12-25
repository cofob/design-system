using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>
/// Data from the server: gray lines while it loads, an error with a button, or the content. The content is created again only if its
/// data changed, so that the rest of the page keeps its focus and its scroll position.
/// </summary>
public sealed partial class LoadView : ContentControl
{
    object? shown;

    public LoadView()
    {
        IsTabStop = false;
        HorizontalContentAlignment = HorizontalAlignment.Stretch;
    }

    /// <param name="name">What loads, such as services.</param>
    /// <param name="resources">The requests that the content needs.</param>
    /// <param name="key">The data of the content.</param>
    /// <param name="create">Creates the content after the data is there.</param>
    internal void Show(string name, IResource[] resources, Func<object?> key, Func<UIElement> create)
    {
        foreach (var resource in resources) resource.LoadOnce();
        if (resources.All(resource => resource.HasData)) Show(key(), create);
        else if (resources.FirstOrDefault(resource => !resource.HasData && resource.Error is not null) is { Error: { } error })
        {
            Show(("Error", error), () => Failure(name, error, () =>
            {
                foreach (var resource in resources.Where(resource => !resource.HasData)) _ = resource.Load();
            }));
        }
        else Show("Loading", () => Lines(name));
    }

    /// <summary>Content without a request.</summary>
    internal void Show(object? key, Func<UIElement> create)
    {
        if (Content is not null && Equals(shown, key)) return;
        shown = key;
        var focus = FocusKeeper.NameIn(this);
        Content = create();
        if (focus is not null) FocusKeeper.Return(this, focus);
    }

    internal static CfEmptyState Failure(string name, string error, Action retry) => new()
    {
        Title = $"The {name} did not load",
        Description = error,
        Action = Parts.Button("Try again", retry, CfVariant.Secondary),
    };

    internal static StackPanel Lines(string name)
    {
        var lines = new StackPanel { Gap = CfGap.Sm };
        for (var line = 0; line < 4; line++) lines.Children.Add(new CfSkeleton { Variant = CfSkeletonVariant.Text });
        lines.Children.Add(new TextBlock { Text = $"Loading {name}", Tone = CfTone.Muted, Size = CfSize.Sm });
        AutomationProperties.SetLiveSetting(lines.Children[^1], Microsoft.UI.Xaml.Automation.Peers.AutomationLiveSetting.Polite);
        return lines;
    }
}
