using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

public static partial class Cf
{
    /// <summary>Scrolls a SelectorBar with many items to the selected one. The bar does it itself only for the keyboard.</summary>
    public static void ShowSelectedItem(SelectorBar bar)
    {
        if (bar.IsLoaded) Show();
        else bar.Loaded += Once;

        void Once(object sender, RoutedEventArgs args)
        {
            bar.Loaded -= Once;
            Show();
        }

        async void Show()
        {
            // ItemsView.StartBringItemIntoView can stay in an endless loop on a busy computer, so this scrolls the view itself.
            // The view ignores a request before its first frame, and it has no event for it. It also knows the place of an item
            // only when the item is near the visible part, so the first request can go to an estimated place.
            double asked = 0;
            for (var attempt = 0; attempt < 12 && bar.IsLoaded; attempt++)
            {
                await Task.Delay(50);
                if (ScrollView(bar) is not { } scroll || SelectedOffset(bar, scroll) is not var (offset, isExact)) return;
                // Someone else scrolled the bar.
                if (scroll.HorizontalOffset > 0 && Math.Abs(scroll.HorizontalOffset - asked) > 1) return;
                if (isExact && Math.Abs(scroll.HorizontalOffset - offset) <= 1) return;
                asked = offset;
                scroll.ScrollTo(offset, 0, new(ScrollingAnimationMode.Disabled, ScrollingSnapPointsMode.Ignore));
            }
        }
    }

    internal static ScrollView? ScrollView(DependencyObject root)
    {
        for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
        {
            var child = VisualTreeHelper.GetChild(root, index);
            if (((child as ItemsView)?.ScrollView ?? ScrollView(child)) is { } found) return found;
        }
        return null;
    }

    /// <summary>The offset with the selected item in the middle. It is an estimate if the view did not create the item yet.</summary>
    internal static (double Offset, bool IsExact)? SelectedOffset(SelectorBar bar, ScrollView scroll)
    {
        var index = bar.Items.ToList().FindIndex(item => item.IsSelected);
        if (index < 0) return null;
        var item = bar.Items[index];
        var isExact = false;
        var middle = scroll.ExtentWidth * (index + 0.5) / bar.Items.Count;
        if (item.ActualWidth > 0 && VisualTreeHelper.GetParent(item) is not null)
        {
            // An item that is not in use is far outside.
            var left = item.TransformToVisual(scroll.Content).TransformPoint(default).X;
            isExact = left >= 0;
            if (isExact) middle = left + item.ActualWidth / 2;
        }
        return (Math.Clamp(middle - scroll.ViewportWidth / 2, 0, Math.Max(0, scroll.ScrollableWidth)), isExact);
    }
}
