using System.Collections.ObjectModel;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class TableSelectionPage : GalleryPage
{
    public TableSelectionPage() => InitializeComponent();

    string[] FileNames { get; } = ["notes.md", "photo.jpg", "report.pdf"];

    ObservableCollection<string> BranchNames { get; } = ["search", "table", "upload"];

    Func<object, object?> Text { get; } = item => item;

    protected override void Ready() => Files.SelectedItems.Add("photo.jpg");

    void ShowCount(object? sender, EventArgs args)
    {
        Count.Text = $"{Branches.SelectedItems.Count} selected";
        Delete.IsEnabled = Branches.SelectedItems.Count > 0;
    }

    void Remove(object sender, RoutedEventArgs args)
    {
        foreach (string branch in Branches.SelectedItems.ToArray()) BranchNames.Remove(branch);
    }
}
