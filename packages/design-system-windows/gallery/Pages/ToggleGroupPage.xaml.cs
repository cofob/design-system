using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ToggleGroupPage : GalleryPage
{
    public ToggleGroupPage() => InitializeComponent();

    readonly (string Title, string Tag)[] issues = [("Login fails", "bug"), ("Dark theme", "feature"), ("Install guide", "docs")];

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new ToggleButton { Content = "Bugs", Style = (Style)Application.Current.Resources["CfToggleItemMdStyle"] };
        yield return () => new ToggleButton { Content = "Bugs", IsChecked = true, Style = (Style)Application.Current.Resources["CfToggleItemMdStyle"] };
    }

    protected override void Ready() => ShowIssues(null, EventArgs.Empty);

    void ShowIssues(object? sender, EventArgs e) => Issues.Text = string.Join(
        ", ", issues.Where(issue => Tags.SelectedValues.Count == 0 || Tags.SelectedValues.Contains(issue.Tag)).Select(issue => issue.Title));
}
