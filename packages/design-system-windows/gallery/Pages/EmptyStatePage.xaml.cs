using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class EmptyStatePage : GalleryPage
{
    public EmptyStatePage() => InitializeComponent();

    static readonly string[] notes = ["Reading list", "Release plan", "Travel"];

    protected override void Ready() => Search(this, null);

    void Search(object sender, TextChangedEventArgs? args)
    {
        Results.Children.Clear();
        foreach (var note in notes.Where(note => note.Contains(Query.Text, StringComparison.CurrentCultureIgnoreCase)))
        {
            Results.Children.Add(new TextBlock { Text = note, Size = CfSize.Md });
        }
        Empty.Description = $"No note contains “{Query.Text}”.";
        Empty.Visibility = Results.Children.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    void Clear(object sender, RoutedEventArgs args) => Query.Text = "";
}
