using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ContextMenuPage : GalleryPage
{
    public ContextMenuPage() => InitializeComponent();

    static readonly (string Name, bool IsLocked)[] files = [("report.pdf", false), ("budget.csv", true)];

    public override Action[] Popups() => [() => Note.ContextFlyout.ShowAt(Note)];

    protected override void Ready() => Files.ItemsSource = files.Select(file => file.Name).ToArray();

    void Choose(UIElement sender, ContextRequestedEventArgs args)
    {
        // The menu key asks for the item with the focus, and the pointer for the item under it.
        var name = (args.OriginalSource as FrameworkElement)?.DataContext as string ?? (args.OriginalSource as ListViewItem)?.Content as string;
        var file = files.FirstOrDefault(file => file.Name == name, files[0]);
        Download.Text = $"Download {file.Name}";
        Download.Tag = Delete.Tag = file.Name;
        Delete.IsEnabled = !file.IsLocked;
    }

    void Run(object sender, RoutedEventArgs args) => Status.Text = $"{((FrameworkElement)sender).Name}: {((FrameworkElement)sender).Tag}";

    void ShowMap(UIElement sender, ContextRequestedEventArgs args)
    {
        var menu = new MenuFlyout { Items = { new MenuFlyoutItem { Text = "Add a pin" }, new MenuFlyoutItem { Text = "Center the map" } } };
        menu.Opened += (_, _) => State.Text = "Open";
        menu.Closed += (_, _) => State.Text = "Closed";
        args.Handled = true;
        menu.ShowAt(sender, new FlyoutShowOptions { Position = args.TryGetPosition(sender, out var point) ? point : null });
    }
}
