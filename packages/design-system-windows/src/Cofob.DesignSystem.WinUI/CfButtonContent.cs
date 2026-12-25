using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;
using Microsoft.UI.Xaml.Shapes;
using Windows.UI.ViewManagement;

namespace Cofob.DesignSystem;

/// <summary>The spinner, the icons, and the content of a button. The button styles use it as the ContentTemplate.</summary>
public sealed partial class CfButtonContent : ContentControl
{
    static readonly UISettings settings = new();

    /// <summary>Tests turn the animation off to get the same picture each time.</summary>
    internal static bool AnimationsEnabled { get; set; } = settings.AnimationsEnabled;

    Button? button;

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
            while (parent is not null and not Button)
            {
                // The states of the button change the color of this presenter. A shape does not inherit it.
                presenter = parent as ContentPresenter ?? presenter;
                parent = VisualTreeHelper.GetParent(parent);
            }
            ((Shape)GetTemplateChild("SpinnerRing")).SetBinding(
                Shape.StrokeProperty, new Binding { Source = presenter, Path = new(nameof(ContentPresenter.Foreground)) });
            button = parent as Button;
            foreach (var property in (DependencyProperty[])[Cf.VariantProperty, Cf.IsLoadingProperty, Cf.StartIconProperty, Cf.EndIconProperty])
            {
                button?.RegisterPropertyChangedCallback(property, (_, _) => Update());
            }
        }
        Update();
    }

    /// <inheritdoc/>
    protected override void OnContentChanged(object oldContent, object newContent)
    {
        base.OnContentChanged(oldContent, newContent);
        Update();
    }

    void Update()
    {
        if (button is null) return;
        var loading = Cf.GetIsLoading(button);
        SetIcon("Start", loading ? null : Cf.GetStartIcon(button));
        SetIcon("End", loading ? null : Cf.GetEndIcon(button));
        ((ContentPresenter)GetTemplateChild("Label")).ContentTemplate =
            Cf.GetVariant(button) == CfVariant.Link && Content is string
                ? (DataTemplate)Application.Current.Resources["CfUnderlinedTextTemplate"]
                : null;
        VisualStateManager.GoToState(this, loading ? "Loading" : "Ready", false);
        if (GetTemplateChild("Spin") is Storyboard spin)
        {
            if (loading && AnimationsEnabled) spin.Begin();
            else spin.Stop();
        }
    }

    /// <summary>An icon gets the icon size of the density. Text keeps the size of the button.</summary>
    void SetIcon(string part, object? icon)
    {
        var box = (Viewbox)GetTemplateChild($"{part}Icon");
        var text = (ContentPresenter)GetTemplateChild($"{part}Text");
        var element = icon as UIElement;
        box.Child = element;
        box.Visibility = element is null ? Visibility.Collapsed : Visibility.Visible;
        text.Content = element is null ? icon : null;
        text.Visibility = element is null && icon is not null ? Visibility.Visible : Visibility.Collapsed;
    }
}
