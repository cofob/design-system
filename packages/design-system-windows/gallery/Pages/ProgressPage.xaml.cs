using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ProgressPage : GalleryPage
{
    public ProgressPage() => InitializeComponent();

    void ShowNextStep(object sender, RoutedEventArgs args)
    {
        Setup.Value = Setup.Value % 5 + 1;
        Setup.ValueText = $"Step {Setup.Value} of 5";
    }
}
