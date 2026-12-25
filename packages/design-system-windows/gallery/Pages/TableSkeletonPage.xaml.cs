using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class TableSkeletonPage : GalleryPage
{
    public TableSkeletonPage() => InitializeComponent();

    Entry[] Totals { get; } = [new("June", "€16"), new("July", "€18")];

    void Load(object sender, RoutedEventArgs args)
    {
        Invoices.IsLoading = !Invoices.IsLoading;
        Toggle.Content = Invoices.IsLoading ? "Show data" : "Show loading";
    }
}
