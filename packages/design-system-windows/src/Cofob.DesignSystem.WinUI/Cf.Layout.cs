using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>The space between the children of a layout.</summary>
public enum CfGap
{
    /// <summary>No space.</summary>
    None,

    /// <summary>Extra small.</summary>
    Xs,

    /// <summary>Small.</summary>
    Sm,

    /// <summary>Medium.</summary>
    Md,

    /// <summary>Large.</summary>
    Lg,

    /// <summary>Extra large.</summary>
    Xl,
}

public static partial class Cf
{
    /// <summary>The Spacing of a StackPanel. It follows the density.</summary>
    public static readonly DependencyProperty GapProperty = Register("Gap", typeof(object), null, OnGapChanged);

#pragma warning disable CS1591 // The properties have the documentation.
    public static CfGap? GetGap(StackPanel element) => (CfGap?)element.GetValue(GapProperty);
    public static void SetGap(StackPanel element, CfGap? value) => element.SetValue(GapProperty, value);
#pragma warning restore CS1591

    static void OnGapChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not StackPanel panel) return;
        if (args.NewValue is CfGap gap) panel.SetResource(StackPanel.SpacingProperty, StackGapKey(gap));
        else panel.ClearResource(StackPanel.SpacingProperty);
    }

    /// <summary>The space between blocks.</summary>
    internal static string StackGapKey(CfGap gap) => gap switch
    {
        CfGap.None => "CfSpace0",
        CfGap.Xs => "CfSpace1",
        CfGap.Sm => "CfSpace2",
        CfGap.Md => "CfSpace4",
        CfGap.Lg => "CfSpace8",
        _ => "CfSpace12",
    };

    /// <summary>The space between controls in one line.</summary>
    internal static string InlineGapKey(CfGap gap) => gap switch
    {
        CfGap.None => "CfSpace0",
        CfGap.Xs => "CfSpace1",
        CfGap.Sm => "CfSpace2",
        CfGap.Md => "CfSpace3",
        CfGap.Lg => "CfSpace6",
        _ => "CfSpace10",
    };
}
