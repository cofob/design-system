using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The icon or the text of a button in a <see cref="CfToggleGroup"/>, with <see cref="Cf.StartIconProperty"/> before the text.</summary>
public sealed partial class CfToggleItemContent : Control
{
    ToggleButton? button;

    /// <summary>Creates the content.</summary>
    public CfToggleItemContent() => DefaultStyleKey = typeof(CfToggleItemContent);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (button is null)
        {
            DependencyObject? parent = this;
            while (parent is not null and not ToggleButton) parent = VisualTreeHelper.GetParent(parent);
            button = parent as ToggleButton;
            foreach (var property in (DependencyProperty[])[ContentControl.ContentProperty, Cf.StartIconProperty, FontSizeProperty, PaddingProperty])
            {
                button?.RegisterPropertyChangedCallback(property, (_, _) => Update());
            }
        }
        Update();
    }

    void Update()
    {
        if (button is null) return;
        var icon = button.Content as IconElement ?? Cf.GetStartIcon(button) as IconElement;
        var box = (Viewbox)GetTemplateChild("Icon");
        var label = (ContentPresenter)GetTemplateChild("Label");
        var iconOnly = button.Content is IconElement;
        label.Content = iconOnly ? null : button.Content;
        label.Visibility = iconOnly ? Visibility.Collapsed : Visibility.Visible;
        // The icon is the content of the button already, so it cannot be the child of another element.
        ((ContentPresenter)GetTemplateChild("IconPresenter")).Content = icon;
        box.Visibility = icon is null ? Visibility.Collapsed : Visibility.Visible;
        box.SetResource(HeightProperty, button.FontSize <= CfResources.Number(button, "CfFontXs") ? "CfIcon3_5" : "CfIcon5");
        // A button with only an icon is a square.
        ((StackPanel)GetTemplateChild("Parts")).Margin = iconOnly ? new(0) : button.Padding;
    }
}
