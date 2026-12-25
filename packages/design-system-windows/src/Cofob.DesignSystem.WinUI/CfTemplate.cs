using System.Windows.Input;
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

    /// <summary>The background of a disabled control in the system style.</summary>
    public static readonly DependencyProperty DisabledBackgroundProperty = Register("DisabledBackground", typeof(Brush), null);

    /// <summary>The text color of a disabled control.</summary>
    public static readonly DependencyProperty DisabledForegroundProperty = Register("DisabledForeground", typeof(Brush), null);

    /// <summary>The background under the pointer while a button is pressed, in the system style.</summary>
    public static readonly DependencyProperty PressedBackgroundProperty = Register("PressedBackground", typeof(Brush), null);

    /// <summary>The height of the track of a switch or a ProgressBar.</summary>
    public static readonly DependencyProperty TrackHeightProperty = Register("TrackHeight", typeof(double), 20d);

    /// <summary>The width of the label at the side of a field. Without a number the label is on top. CfFieldLayout sets it.</summary>
    public static readonly DependencyProperty LabelWidthProperty = Register("LabelWidth", typeof(double), double.NaN);

    /// <summary>The font size of a heading in a wide window. Without it the size does not change.</summary>
    public static readonly DependencyProperty HeadingWideProperty = DependencyProperty.RegisterAttached(
        "HeadingWide", typeof(double), typeof(CfTemplate), new(0d, (target, _) => CfFluidHeading.Follow((Microsoft.UI.Xaml.Controls.TextBlock)target)));

    /// <summary>The largest height of the text in a TextBox.</summary>
    public static readonly DependencyProperty TextMaxHeightProperty = Register("TextMaxHeight", typeof(double), double.PositiveInfinity);

    /// <summary>The largest width of the content in a banner.</summary>
    public static readonly DependencyProperty ContentMaxWidthProperty = Register("ContentMaxWidth", typeof(double), double.PositiveInfinity);

    /// <summary>The label at the side is at the top of the field.</summary>
    public static readonly DependencyProperty IsTallProperty = Register("IsTall", typeof(bool), false);

    /// <summary>Visible while the control has an error.</summary>
    public static readonly DependencyProperty ErrorVisibilityProperty =
        Register("ErrorVisibility", typeof(Visibility), Visibility.Collapsed);

    /// <summary>Visible while the group of a choice has an error.</summary>
    public static readonly DependencyProperty GroupErrorVisibilityProperty =
        Register("GroupErrorVisibility", typeof(Visibility), Visibility.Collapsed);

    /// <summary>The margin that puts the mark of a choice in the middle of its first line.</summary>
    public static readonly DependencyProperty MarkMarginProperty = Register("MarkMargin", typeof(Thickness), default(Thickness));

    /// <summary>Visible if the field is required.</summary>
    public static readonly DependencyProperty RequiredVisibilityProperty =
        Register("RequiredVisibility", typeof(Visibility), Visibility.Collapsed);

    /// <summary>Visible if a dialog has a button in its corner.</summary>
    public static readonly DependencyProperty DismissVisibilityProperty =
        Register("DismissVisibility", typeof(Visibility), Visibility.Collapsed);

    /// <summary>Closes the dialog.</summary>
    public static readonly DependencyProperty DismissCommandProperty = Register("DismissCommand", typeof(ICommand), null);

#pragma warning disable CS1591 // The properties have the documentation.
    public static Brush? GetHoverBackground(DependencyObject element) => (Brush?)element.GetValue(HoverBackgroundProperty);
    public static void SetHoverBackground(DependencyObject element, Brush? value) => element.SetValue(HoverBackgroundProperty, value);
    public static Brush? GetDisabledBackground(DependencyObject element) => (Brush?)element.GetValue(DisabledBackgroundProperty);
    public static void SetDisabledBackground(DependencyObject element, Brush? value) => element.SetValue(DisabledBackgroundProperty, value);
    public static Brush? GetDisabledForeground(DependencyObject element) => (Brush?)element.GetValue(DisabledForegroundProperty);
    public static void SetDisabledForeground(DependencyObject element, Brush? value) => element.SetValue(DisabledForegroundProperty, value);
    public static Brush? GetPressedBackground(DependencyObject element) => (Brush?)element.GetValue(PressedBackgroundProperty);
    public static void SetPressedBackground(DependencyObject element, Brush? value) => element.SetValue(PressedBackgroundProperty, value);
    public static double GetTrackHeight(DependencyObject element) => (double)element.GetValue(TrackHeightProperty);
    public static void SetTrackHeight(DependencyObject element, double value) => element.SetValue(TrackHeightProperty, value);
    public static double GetHeadingWide(DependencyObject element) => (double)element.GetValue(HeadingWideProperty);
    public static void SetHeadingWide(DependencyObject element, double value) => element.SetValue(HeadingWideProperty, value);
    public static double GetLabelWidth(DependencyObject element) => (double)element.GetValue(LabelWidthProperty);
    public static void SetLabelWidth(DependencyObject element, double value) => element.SetValue(LabelWidthProperty, value);
    public static double GetTextMaxHeight(DependencyObject element) => (double)element.GetValue(TextMaxHeightProperty);
    public static void SetTextMaxHeight(DependencyObject element, double value) => element.SetValue(TextMaxHeightProperty, value);
    public static double GetContentMaxWidth(DependencyObject element) => (double)element.GetValue(ContentMaxWidthProperty);
    public static void SetContentMaxWidth(DependencyObject element, double value) => element.SetValue(ContentMaxWidthProperty, value);
    public static bool GetIsTall(DependencyObject element) => (bool)element.GetValue(IsTallProperty);
    public static void SetIsTall(DependencyObject element, bool value) => element.SetValue(IsTallProperty, value);
    public static Visibility GetErrorVisibility(DependencyObject element) => (Visibility)element.GetValue(ErrorVisibilityProperty);
    public static void SetErrorVisibility(DependencyObject element, Visibility value) => element.SetValue(ErrorVisibilityProperty, value);
    public static Visibility GetGroupErrorVisibility(DependencyObject element) => (Visibility)element.GetValue(GroupErrorVisibilityProperty);
    public static void SetGroupErrorVisibility(DependencyObject element, Visibility value) => element.SetValue(GroupErrorVisibilityProperty, value);
    public static Thickness GetMarkMargin(DependencyObject element) => (Thickness)element.GetValue(MarkMarginProperty);
    public static void SetMarkMargin(DependencyObject element, Thickness value) => element.SetValue(MarkMarginProperty, value);
    public static Visibility GetRequiredVisibility(DependencyObject element) => (Visibility)element.GetValue(RequiredVisibilityProperty);
    public static void SetRequiredVisibility(DependencyObject element, Visibility value) => element.SetValue(RequiredVisibilityProperty, value);
    public static Visibility GetDismissVisibility(DependencyObject element) => (Visibility)element.GetValue(DismissVisibilityProperty);
    public static void SetDismissVisibility(DependencyObject element, Visibility value) => element.SetValue(DismissVisibilityProperty, value);
    public static ICommand? GetDismissCommand(DependencyObject element) => (ICommand?)element.GetValue(DismissCommandProperty);
    public static void SetDismissCommand(DependencyObject element, ICommand? value) => element.SetValue(DismissCommandProperty, value);
#pragma warning restore CS1591
}
