using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ActionBarPage : GalleryPage
{
    public ActionBarPage() => InitializeComponent();

    static readonly string[] saved = ["Kitchen", "Ground floor", "Ada", ""];

    protected override void Ready() => Reset(this, new());

    void Reset(object sender, RoutedEventArgs args)
    {
        foreach (var (box, text) in Room.Children.Cast<TextBox>().Zip(saved)) box.Text = text;
    }

    void Edit(object sender, TextChangedEventArgs args)
    {
        var changed = !Room.Children.Cast<TextBox>().Select(box => box.Text).SequenceEqual(saved);
        State.Text = changed ? "Not saved" : "No changes";
        Discard.IsEnabled = Save.IsEnabled = changed;
    }
}
