using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class DropdownMenuPage : GalleryPage
{
    public DropdownMenuPage() => InitializeComponent();

    Entry[] Files { get; } = [new("report.pdf", "Actions for report.pdf"), new("budget.csv", "Actions for budget.csv")];

    string order = "Newest";
    bool isOpen;

    public override Action[] Popups() =>
    [
        () => File.Flyout.ShowAt(File),
        () => Share.Flyout.ShowAt(Share),
        () => Check.Flyout.ShowAt(Check),
        () => Radio.Flyout.ShowAt(Radio),
        () => Small.Flyout.ShowAt(Small),
        () => Large.Flyout.ShowAt(Large),
    ];

    public override IEnumerable<Func<Control>> States() => (Func<Control>[])
    [
        () => new MenuFlyoutItem { Text = "Rename", Width = 120 },
        () => new MenuFlyoutItem { Text = "Delete", Width = 120, Tone = CfTone.Danger },
        () => new ToggleMenuFlyoutItem { Text = "Size", Width = 120, IsChecked = true },
        () => new MenuFlyoutSubItem { Text = "Export", Width = 120 },
    ];

    void ShowColumns(object sender, RoutedEventArgs args)
    {
        var visible = ((ToggleMenuFlyoutItem[])[SizeColumn, OwnerColumn]).Where(item => item.IsChecked).Select(item => item.Text).ToArray();
        Columns.Text = $"Visible columns: {(visible.Length > 0 ? string.Join(", ", visible) : "none")}";
    }

    void ShowDensity(object sender, RoutedEventArgs args) => DensityText.Text = $"Density: {((RadioMenuFlyoutItem)sender).Text}";

    void Sort(object sender, RoutedEventArgs args) => ShowState(((MenuFlyoutItem)sender).Text, isOpen);

    void SortOpened(object? sender, object args) => ShowState(order, true);

    void SortClosed(object? sender, object args) => ShowState(order, false);

    void ShowState(string selected, bool open)
    {
        (order, isOpen) = (selected, open);
        State.Text = $"{(open ? "Open" : "Closed")}, selected: {order}";
    }
}
