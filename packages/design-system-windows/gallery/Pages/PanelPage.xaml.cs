using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class PanelPage : GalleryPage
{
    public PanelPage() => InitializeComponent();

    static readonly string[] files = ["about.md", "blog.md", "contact.md", "index.md", "news.md", "photos.md", "projects.md", "uses.md"];

    Entry[] Orders { get; } = [.. Enumerable.Range(1041, 8).Select(order => new Entry($"{order}", "Paid"))];

    protected override void Ready() => Show("");

    void Search(AutoSuggestBox box, AutoSuggestBoxTextChangedEventArgs args) => Show(box.Text);

    void Show(string query)
    {
        var found = files.Where(file => file.Contains(query, StringComparison.OrdinalIgnoreCase)).ToArray();
        Files.ItemsSource = found;
        Found.Text = $"{found.Length} pages";
    }
}
