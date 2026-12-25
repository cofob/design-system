using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class PopoverPage : GalleryPage
{
    public PopoverPage() => InitializeComponent();

    public override Action[] Popups() => [() => Open(Storage), () => Open(Drafts)];

    static void Open(Button button)
    {
        // A picture during the animation has no content.
        button.Flyout.AreOpenCloseAnimationsEnabled = false;
        button.Flyout.ShowAt(button);
    }

    void ShareOpened(object? sender, object args) => State.Text = "Open";

    void ShareClosed(object? sender, object args) => State.Text = "Closed";

    void Copy(object sender, RoutedEventArgs args) => Share.Hide();
}
