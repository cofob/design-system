using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The spinner, the icons, and the content of a button. The button styles use it as the ContentTemplate.</summary>
public sealed partial class CfButtonContent : Control
{
    ButtonBase? button;

    /// <summary>Creates the content.</summary>
    public CfButtonContent() => DefaultStyleKey = typeof(CfButtonContent);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        if (button is null)
        {
            DependencyObject? parent = this;
            ContentPresenter? presenter = null;
            while (parent is not null and not ButtonBase)
            {
                // The states of the button change the color of this presenter. A shape does not inherit it.
                presenter = parent as ContentPresenter ?? presenter;
                parent = VisualTreeHelper.GetParent(parent);
            }
            ((CfRing)GetTemplateChild("Spinner")).SetBinding(
                ForegroundProperty, new Binding { Source = presenter, Path = new(nameof(ContentPresenter.Foreground)) });
            button = parent as ButtonBase;
            foreach (var property in (DependencyProperty[])[
                ContentControl.ContentProperty, Cf.VariantProperty, Cf.SizeProperty, Cf.IsIconOnlyProperty, Cf.IsLoadingProperty, Cf.StartIconProperty,
                Cf.EndIconProperty, Cf.IsExternalProperty, Cf.UnderlineProperty, Cf.IsQuietProperty,
                ButtonBase.IsPointerOverProperty, UIElement.FocusStateProperty,
            ])
            {
                button?.RegisterPropertyChangedCallback(property, (_, _) => Update());
            }
        }
        Update();
    }

    void Update()
    {
        if (button is null) return;
        var loading = Cf.GetIsLoading(button);
        // The icon of an icon button has the size of the button.
        // The data context of a template is not set for a content that is an element, so it comes from the button.
        var content = button.Content;
        var icon = Cf.GetIsIconOnly(button) ? content as UIElement : null;
        SetIcon("Start", loading ? null : Cf.GetStartIcon(button));
        var own = (Viewbox)GetTemplateChild("OwnIcon");
        own.Visibility = icon is not null && !loading ? Visibility.Visible : Visibility.Collapsed;
        own.SetResource(HeightProperty, IconSizeKey);
        ((ContentPresenter)GetTemplateChild("OwnIconPresenter")).Content = icon;
        SetIcon("End", loading ? null : Cf.GetEndIcon(button) ?? (IsExternal ? new FontIcon { Glyph = "\uE8A7" } : null));
        var label = (ContentPresenter)GetTemplateChild("Label");
        label.Visibility = icon is not null || loading && Cf.GetIsIconOnly(button) ? Visibility.Collapsed : Visibility.Visible;
        label.Content = icon is null ? content : null;
        label.ContentTemplate = content is string && IsUnderlined
            ? (DataTemplate)Application.Current.Resources["CfUnderlinedTextTemplate"]
            : null;
        ((CfRing)GetTemplateChild("Spinner")).IsActive = loading;
    }

    bool IsUnderlined => button!.GetValue(Cf.VariantProperty) is { } variant
        ? variant is CfVariant.Link
        : button is HyperlinkButton link && (Cf.GetIsQuiet(link) || Cf.GetUnderline(link) switch
        {
            CfUnderline.Always => true,
            CfUnderline.None => false,
            _ => link.IsPointerOver || link.FocusState == FocusState.Keyboard,
        });

    bool IsExternal => button is HyperlinkButton link && Cf.GetIsExternal(link);

    string IconSizeKey => button is null || !Cf.GetIsIconOnly(button)
        ? IsExternal ? "CfIcon3_5" : "CfIcon4_5"
        : Cf.GetSize(button) switch
        {
            CfSize.Xs => "CfIcon3_5",
            CfSize.Sm => "CfIcon4",
            CfSize.Lg => "CfIcon6",
            _ => "CfIcon5",
        };

    /// <summary>An icon gets the icon size of the density. Text keeps the size of the button.</summary>
    void SetIcon(string part, object? icon)
    {
        var box = (Viewbox)GetTemplateChild($"{part}Icon");
        var text = (ContentPresenter)GetTemplateChild($"{part}Text");
        var element = icon as UIElement;
        if (box.Child != element) box.Child = element;
        box.SetResource(HeightProperty, IconSizeKey);
        box.Visibility = element is null ? Visibility.Collapsed : Visibility.Visible;
        text.Content = element is null ? icon : null;
        text.Visibility = element is null && icon is not null ? Visibility.Visible : Visibility.Collapsed;
    }
}
