using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class SearchResultCardPage : GalleryPage
{
    public SearchResultCardPage() => InitializeComponent();

    readonly CfPost[] posts = [new() { Title = "How I test backups" }, new() { Title = "How to subset a font" }];

    public CfPost Layers { get; } = new()
    {
        Title = "CSS cascade layers",
        Published = "19 July 2026",
        ReadingTime = "6 min read",
        Tags = new[] { "css", "layout" },
    };

    protected override void Ready() => ShowResults();

    void ShowResults(AutoSuggestBox sender, AutoSuggestBoxTextChangedEventArgs args)
    {
        // The event of the first text can come after the page closed.
        if (args.Reason == AutoSuggestionBoxTextChangeReason.UserInput) ShowResults();
    }

    void ShowResults()
    {
        var query = Search.Text.Trim();
        Results.Children.Clear();
        foreach (var post in posts.Where(post => post.Title.Contains(query, StringComparison.OrdinalIgnoreCase)))
        {
            Results.Children.Add(new CfSearchResultCard { Post = post, Query = query, NavigateUri = new("https://design.cofob.dev/") });
        }
    }
}
