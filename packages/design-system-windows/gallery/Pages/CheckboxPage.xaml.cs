using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class CheckboxPage : GalleryPage
{
    public CheckboxPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CheckBox { Content = "Off" };
        yield return () => new CheckBox { Content = "On", IsChecked = true };
    }

    protected override void Ready() => UpdateAll(this, new());

    bool IsOn(bool? value) => value == true;

    void UpdateAll(object sender, RoutedEventArgs e) => All.IsChecked = Inbox.IsChecked == Projects.IsChecked ? Inbox.IsChecked : null;

    void SelectAll(object sender, RoutedEventArgs e)
    {
        // A click on a mixed box selects all folders.
        var all = Inbox.IsChecked != true || Projects.IsChecked != true;
        (Inbox.IsChecked, Projects.IsChecked, All.IsChecked) = (all, all, all);
    }
}
