using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>Values that the styles give to their templates. Applications do not set them.</summary>
public static partial class CfTemplate
{
    static DependencyProperty Register(string name, Type type, object? defaultValue) =>
        DependencyProperty.RegisterAttached(name, type, typeof(CfTemplate), new(defaultValue));

    /// <summary>The background under the pointer.</summary>
    public static readonly DependencyProperty HoverBackgroundProperty = Register("HoverBackground", typeof(Brush), null);

    /// <summary>The text color of a disabled control. It differs from the normal color only in a contrast theme.</summary>
    public static readonly DependencyProperty DisabledForegroundProperty = Register("DisabledForeground", typeof(Brush), null);

    /// <summary>The height of the track of a switch.</summary>
    public static readonly DependencyProperty TrackHeightProperty = Register("TrackHeight", typeof(double), 20d);

    /// <summary>Visible while the control has an error.</summary>
    public static readonly DependencyProperty ErrorVisibilityProperty =
        Register("ErrorVisibility", typeof(Visibility), Visibility.Collapsed);

    /// <summary>Visible if the field is required.</summary>
    public static readonly DependencyProperty RequiredVisibilityProperty =
        Register("RequiredVisibility", typeof(Visibility), Visibility.Collapsed);

#pragma warning disable CS1591 // The properties have the documentation.
    public static Brush? GetHoverBackground(DependencyObject element) => (Brush?)element.GetValue(HoverBackgroundProperty);
    public static void SetHoverBackground(DependencyObject element, Brush? value) => element.SetValue(HoverBackgroundProperty, value);
    public static Brush? GetDisabledForeground(DependencyObject element) => (Brush?)element.GetValue(DisabledForegroundProperty);
    public static void SetDisabledForeground(DependencyObject element, Brush? value) => element.SetValue(DisabledForegroundProperty, value);
    public static double GetTrackHeight(DependencyObject element) => (double)element.GetValue(TrackHeightProperty);
    public static void SetTrackHeight(DependencyObject element, double value) => element.SetValue(TrackHeightProperty, value);
    public static Visibility GetErrorVisibility(DependencyObject element) => (Visibility)element.GetValue(ErrorVisibilityProperty);
    public static void SetErrorVisibility(DependencyObject element, Visibility value) => element.SetValue(ErrorVisibilityProperty, value);
    public static Visibility GetRequiredVisibility(DependencyObject element) => (Visibility)element.GetValue(RequiredVisibilityProperty);
    public static void SetRequiredVisibility(DependencyObject element, Visibility value) => element.SetValue(RequiredVisibilityProperty, value);
#pragma warning restore CS1591
}
