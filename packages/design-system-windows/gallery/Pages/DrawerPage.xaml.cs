using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class DrawerPage : GalleryPage
{
    public DrawerPage() => InitializeComponent();

    int views;

    public override Action[] Popups() => [() => Filters(this, null), () => _ = Side(CfSide.Bottom, this)];

    async void History(object sender, RoutedEventArgs args) =>
        await new CfDrawer { Title = "History", Content = "Mira changed the title at 09:41." }.ShowAsync((FrameworkElement)sender);

    async void Filters(object sender, RoutedEventArgs? args) => await new CfDrawer
    {
        Title = "Filters",
        Description = "Choose which notes to show.",
        Content = new StackPanel { Children = { new CheckBox { Content = "Drafts" }, new CheckBox { Content = "Archived notes" } } },
        PrimaryButtonText = "Show results",
    }.ShowAsync((FrameworkElement)sender);

    async void Sides(object sender, RoutedEventArgs args) =>
        await Side(Enum.Parse<CfSide>((string)((Button)sender).Tag), (FrameworkElement)sender);

    static Task Side(CfSide side, FrameworkElement owner)
    {
        var name = $"{side}".ToLowerInvariant();
        return new CfDrawer { Side = side, Title = $"{side} drawer", Content = $"Opens from the {name}." }.ShowAsync(owner);
    }

    async void Cart(object sender, RoutedEventArgs args)
    {
        Views.Text = $"Opened: {++views}";
        await new CfDrawer { Title = "Cart", Content = "The cart is empty.", PrimaryButtonText = "Continue shopping" }.ShowAsync((FrameworkElement)sender);
    }

    async void Messages(object sender, RoutedEventArgs args) =>
        await new CfDrawer { Title = "Messages", Content = "Five messages are new.", CloseLabel = "Close messages" }.ShowAsync((FrameworkElement)sender);
}
