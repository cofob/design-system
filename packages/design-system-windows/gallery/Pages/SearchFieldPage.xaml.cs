using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class SearchFieldPage : GalleryPage
{
    public SearchFieldPage() => InitializeComponent();

    protected override void Ready() => ShowCities(Filter, null);

    void ShowCities(AutoSuggestBox sender, AutoSuggestBoxTextChangedEventArgs? args) =>
        Cities.Text = string.Join("\n", ((string[])["Belgrade", "Berlin", "Lisbon"]).Where(city => city.Contains(Filter.Text, StringComparison.OrdinalIgnoreCase)));

    void Search(AutoSuggestBox sender, AutoSuggestBoxQuerySubmittedEventArgs args) => Results.Text = $"Results for {args.QueryText}";
}
