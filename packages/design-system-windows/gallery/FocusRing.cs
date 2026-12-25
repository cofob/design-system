using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.Gallery;

/// <summary>
/// Only one control can have the focus, so the picture of the states draws the ring from the properties of the control.
/// </summary>
static class FocusRing
{
    public static void Show(Control control)
    {
        var cell = (Border)control.Parent;
        cell.Child = null;
        var margin = control.FocusVisualMargin;
        var radius = control.CornerRadius.TopLeft - margin.Left;
        cell.Child = new Grid
        {
            HorizontalAlignment = HorizontalAlignment.Center,
            Children =
            {
                control,
                new Border
                {
                    Margin = margin,
                    BorderBrush = control.FocusVisualPrimaryBrush
                        ?? (Brush)CfResources.Find(control, "CfFocusBrush"),
                    BorderThickness = control.FocusVisualPrimaryThickness,
                    CornerRadius = new(Math.Max(0, radius)),
                    IsHitTestVisible = false,
                },
            },
        };
    }
}
