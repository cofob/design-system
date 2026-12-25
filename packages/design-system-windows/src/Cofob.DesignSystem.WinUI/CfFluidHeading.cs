using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>
/// Makes a large heading grow with the width of the window, as on the web: from the small size at 320 to the large size at 1200.
/// The width of the window does not depend on the heading, so this causes no layout loop.
/// </summary>
sealed class CfFluidHeading
{
    const double narrow = 320, wide = 1200;

    static readonly DependencyProperty instance = DependencyProperty.RegisterAttached(
        "Instance", typeof(object), typeof(CfFluidHeading), new(null));

    readonly TextBlock text;
    XamlRoot? root;
    double set = double.NaN;

    CfFluidHeading(TextBlock text)
    {
        this.text = text;
        text.Loaded += (_, _) => Attach(text.XamlRoot);
        text.Unloaded += (_, _) =>
        {
            if (!text.IsLoaded) Attach(null);
        };
        if (text.IsLoaded) Attach(text.XamlRoot);
    }

    /// <summary>The style of the heading changed.</summary>
    public static void Follow(TextBlock text)
    {
        if (text.GetValue(instance) is CfFluidHeading heading)
        {
            heading.Update();
            // The style can set the small size after this.
            text.DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.High, heading.Update);
        }
        else
        {
            text.SetValue(instance, new CfFluidHeading(text));
        }
    }

    /// <summary>The size for the width of a window.</summary>
    internal static double SizeFor(double small, double large, double width) =>
        Math.Round(small + (large - small) * Math.Clamp((width - narrow) / (wide - narrow), 0, 1), 2);

    void Attach(XamlRoot? next)
    {
        root?.Changed -= OnChanged;
        root = next;
        root?.Changed += OnChanged;
        Update();
    }

    void OnChanged(XamlRoot sender, XamlRootChangedEventArgs args) => Update();

    void Update()
    {
        if (root is null) return;
        // A size that the application set stays. WinUI stores the size with the precision of a float.
        var local = text.ReadLocalValue(TextBlock.FontSizeProperty);
        if (local != DependencyProperty.UnsetValue && !(local is double own && (float)own == (float)set)) return;
        var large = CfTemplate.GetHeadingWide(text);
        text.ClearValue(TextBlock.FontSizeProperty);
        text.ClearValue(TextBlock.LineHeightProperty);
        set = double.NaN;
        // The style has the small size and its line height.
        if (large <= text.FontSize) return;
        var line = text.LineHeight / text.FontSize;
        set = SizeFor(text.FontSize, large, root.Size.Width);
        text.FontSize = set;
        text.LineHeight = set * line;
    }
}
