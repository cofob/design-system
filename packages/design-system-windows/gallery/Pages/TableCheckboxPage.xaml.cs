using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class TableCheckboxPage : GalleryPage
{
    public TableCheckboxPage()
    {
        InitializeComponent();
        Members.CanSelect = member => (string)member != "Linus";
    }

    string[] MemberNames { get; } = ["Ada", "Grace", "Linus"];

    string[] Days { get; } = ["Monday", "Tuesday"];

    Func<object, object?> Text { get; } = item => item;

    protected override void Ready() => Backups.SelectedItems.Add("Monday");

    void Download(object sender, RoutedEventArgs args) => Submitted.Text = string.Join(", ", Days.Where(Backups.SelectedItems.Contains));
}
