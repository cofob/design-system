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
            // The view ignores a request before its first frame, and it has no event for it.
            for (var attempt = 0; attempt < 10 && bar.IsLoaded; attempt++)
            {
                await Task.Delay(50);
                var index = bar.Items.ToList().FindIndex(item => item.IsSelected);
                if (index < 0 || Find(bar) is not { ScrollView: { } scroll } view || scroll.HorizontalOffset > 0) return;
                view.StartBringItemIntoView(index, new() { AnimationDesired = false, HorizontalAlignmentRatio = 0.5 });
            }
        }

        static ItemsView? Find(DependencyObject root)
        {
            for (var index = 0; index < VisualTreeHelper.GetChildrenCount(root); index++)
            {
                var child = VisualTreeHelper.GetChild(root, index);
                if ((child as ItemsView ?? Find(child)) is { } found) return found;
            }
            return null;
        }
    }
}
