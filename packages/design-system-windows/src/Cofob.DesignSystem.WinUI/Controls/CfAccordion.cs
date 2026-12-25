using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>A column of Expander controls. If <see cref="IsMultiple"/> is false, one that opens closes the others.</summary>
public sealed partial class CfAccordion : StackPanel
{
    /// <summary>Several items can be open.</summary>
    public static readonly DependencyProperty IsMultipleProperty =
        DependencyProperty.Register(nameof(IsMultiple), typeof(bool), typeof(CfAccordion), new(false));

    readonly HashSet<Expander> known = [];

    /// <summary>Several items can be open.</summary>
    public bool IsMultiple { get => (bool)GetValue(IsMultipleProperty); set => SetValue(IsMultipleProperty, value); }

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size availableSize)
    {
        var plain = CfTheme.Current.Style == CfStyle.Cofob;
        Spacing = plain ? 0 : 4;
        var items = Children.OfType<Expander>().ToArray();
        foreach (var old in known.Except(items).ToArray())
        {
            known.Remove(old);
            old.Expanding -= CloseOthers;
        }
        foreach (var item in items)
        {
            if (known.Add(item)) item.Expanding += CloseOthers;
            // One line between two items.
            if (plain) item.BorderThickness = new(0, item == items[0] ? 1 : 0, 0, 1);
        }
        return base.MeasureOverride(availableSize);
    }

    void CloseOthers(Expander opened, ExpanderExpandingEventArgs args)
    {
        if (IsMultiple) return;
        foreach (var item in known.Where(item => item != opened)) item.IsExpanded = false;
    }
}
