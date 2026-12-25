using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class SegmentedControlPage : GalleryPage
{
    public SegmentedControlPage() => InitializeComponent();

    readonly (string Title, string Status)[] tasks = [("Update the menu", "Open"), ("Order chairs", "Done")];

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new RadioButton { Content = "List", Style = (Style)Application.Current.Resources["CfSegmentMdStyle"] };
        yield return () => new RadioButton { Content = "List", IsChecked = true, Style = (Style)Application.Current.Resources["CfSegmentMdStyle"] };
    }

    protected override void Ready() => ShowTasks(null, EventArgs.Empty);

    void ShowAlignment(object? sender, EventArgs e) => Value.Text = $"Alignment: {Alignment.SelectedValue}";

    void ShowTasks(object? sender, EventArgs e) =>
        Tasks.Text = string.Join("\n", tasks.Where(task => Filter.SelectedValue is "All" || task.Status == Filter.SelectedValue).Select(task => task.Title));
}
