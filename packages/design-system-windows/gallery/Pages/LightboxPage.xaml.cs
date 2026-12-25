using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Imaging;

namespace Cofob.Gallery.Pages;

public sealed partial class LightboxPage : GalleryPage
{
    public LightboxPage() => InitializeComponent();

    public override Action[] Popups() => [() => _ = Captions(1).ShowAsync(this)];

    static CfLightboxImage Photo(string name, string label, string caption = "") =>
        new(new BitmapImage(new Uri($"ms-appx:///Assets/{name}.png")), label, caption);

    /// <summary>The position of a picture in its grid.</summary>
    static int IndexOf(object sender) => ((Panel)((FrameworkElement)sender).Parent).Children.IndexOf((UIElement)sender);

    static CfLightbox Captions(int index) => new()
    {
        Images = new[]
        {
            Photo("forest", "Fir trees in a row", "The forest in May"),
            Photo("ridge", "A dark ridge under an orange sky", "The ridge at sunset"),
        },
        Index = index,
    };

    async void OpenBasic(object sender, RoutedEventArgs args) => await new CfLightbox
    {
        Images = new[]
        {
            Photo("lake", "Green hills under a blue sky"),
            Photo("forest", "Fir trees in a row"),
            Photo("ridge", "A dark ridge under an orange sky"),
        },
        Index = IndexOf(sender),
    }.ShowAsync((FrameworkElement)sender);

    async void OpenCaptions(object sender, RoutedEventArgs args) => await Captions(IndexOf(sender)).ShowAsync((FrameworkElement)sender);

    async void OpenFigure(object sender, RoutedEventArgs args) => await new CfLightbox
    {
        Images = new[] { Photo("ridge", AutomationProperties.GetName((UIElement)sender), "The ridge at sunset") },
    }.ShowAsync((FrameworkElement)sender);

    async void OpenControlled(object sender, RoutedEventArgs args) => await Show(IndexOf(sender), (FrameworkElement)sender);

    async void View(object sender, RoutedEventArgs args) => await Show(0, (FrameworkElement)sender);

    async Task Show(int index, FrameworkElement owner)
    {
        var lightbox = new CfLightbox
        {
            Images = new[] { Photo("ridge", "A dark ridge under an orange sky"), Photo("lake", "Green hills under a blue sky") },
            Index = index,
        };
        lightbox.IndexChanged += (_, _) => OpenImage.Text = $"Open image: {lightbox.Index + 1}";
        OpenImage.Text = $"Open image: {index + 1}";
        await lightbox.ShowAsync(owner);
        OpenImage.Text = "Open image: none";
    }

    async void OpenLabels(object sender, RoutedEventArgs args) => await new CfLightbox
    {
        Images = new[] { Photo("lake", "Grüne Hügel"), Photo("forest", "Tannen") },
        Index = IndexOf(sender),
        Label = "Bildansicht",
        CloseLabel = "Schließen",
        PreviousLabel = "Vorheriges Bild",
        NextLabel = "Nächstes Bild",
    }.ShowAsync((FrameworkElement)sender);
}
