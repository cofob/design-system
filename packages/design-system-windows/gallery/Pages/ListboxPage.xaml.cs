using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace Cofob.Gallery.Pages;

public sealed partial class ListboxPage : GalleryPage
{
    public ListboxPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new ListViewItem { Content = "Paris", Width = 120 };
        yield return () => new ListViewItem { Content = "Paris", IsSelected = true, Width = 120 };
    }

    protected override void Ready()
    {
        Reviewers.SelectedItems.Add(Reviewers.Items[0]);
        ShowHistory(History, null);
    }

    void ShowReviewers(object sender, SelectionChangedEventArgs e) => Selected.Text =
        $"Selected: {(Reviewers.SelectedItems.Count == 0 ? "none" : string.Join(", ", Reviewers.SelectedItems.Cast<ListViewItem>().Select(item => item.Content)))}";

    void ShowHistory(object sender, SelectionChangedEventArgs? e)
    {
        for (var index = 0; index < History.Items.Count; index++) ((CfListItem)History.Items[index]).IsMuted = index < History.SelectedIndex;
    }

    void Open(object sender, DoubleTappedRoutedEventArgs e) => Opened.Text = $"Opened: {Reports.SelectedItem}";

    void OpenWithEnter(object sender, KeyRoutedEventArgs e)
    {
        if (e.Key == VirtualKey.Enter) Opened.Text = $"Opened: {Reports.SelectedItem}";
    }
}
