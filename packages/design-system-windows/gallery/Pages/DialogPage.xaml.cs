using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class DialogPage : GalleryPage
{
    public DialogPage() => InitializeComponent();

    string name = "Field notes";

    public override Action[] Popups() => [() => About(this, null), () => Delete(this, null)];

    async void About(object sender, RoutedEventArgs? args) =>
        await new ContentDialog { Title = "About this site", Content = "Version 2.4, released on 14 July." }.ShowAsync((FrameworkElement)sender);

    async void Delete(object sender, RoutedEventArgs? args) => await new ContentDialog
    {
        Title = "Delete this project?",
        Description = "You cannot undo this action.",
        Content = "All drafts and images in the project are removed.",
        CloseButtonText = "Cancel",
        PrimaryButtonText = "Delete",
        PrimaryButtonStyle = (Style)Application.Current.Resources["CfButtonDangerMdStyle"],
    }.ShowAsync((FrameworkElement)sender);

    async void Rename(object sender, RoutedEventArgs args)
    {
        var field = new TextBox { Header = "Name", Text = name, IsRequired = true };
        var dialog = new ContentDialog { Title = "Rename project", Content = field, PrimaryButtonText = "Save", DefaultButton = ContentDialogButton.Primary };
        field.TextChanged += (_, _) => dialog.IsPrimaryButtonEnabled = field.Text.Length > 0;
        if (await dialog.ShowAsync((FrameworkElement)sender) != ContentDialogResult.Primary) return;
        name = field.Text;
        ProjectName.Text = $"Name: {name}";
    }

    async void Sizes(object sender, RoutedEventArgs args)
    {
        var button = (Button)sender;
        await new ContentDialog
        {
            Size = Enum.Parse<CfSize>((string)button.Tag),
            Title = button.Content,
            Content = "Version 2.4, released on 14 July.",
        }.ShowAsync(button);
    }

    async void Releases(object sender, RoutedEventArgs args) => await new ContentDialog
    {
        Title = "Releases",
        Content = new ItemsControl { ItemsSource = Enumerable.Range(1, 24).Select(release => $"Version 2.{25 - release}").ToArray() },
        CloseButtonText = "Done",
    }.ShowAsync((FrameworkElement)sender);

    // The menu closes, so the button gets the focus back.
    async void Details(object sender, RoutedEventArgs args) =>
        await new ContentDialog { Title = "File details", Content = "report.pdf, 1.2 MB" }.ShowAsync(File);

    async void Comments(object sender, RoutedEventArgs args) =>
        await new ContentDialog { Title = "Comments", Content = "Three comments are open.", CloseLabel = "Close comments" }.ShowAsync((FrameworkElement)sender);
}
