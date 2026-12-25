using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The purpose of a button.</summary>
public enum CfVariant
{
    /// <summary>The main action of a view.</summary>
    Primary,

    /// <summary>Another action.</summary>
    Secondary,

    /// <summary>An action without a surface.</summary>
    Ghost,

    /// <summary>An action that deletes data.</summary>
    Danger,

    /// <summary>An action that looks like a link in a text.</summary>
    Link,
}

/// <summary>The size of a control.</summary>
public enum CfSize
{
    /// <summary>Extra small, for icon buttons.</summary>
    Xs,

    /// <summary>Small.</summary>
    Sm,

    /// <summary>Medium.</summary>
    Md,

    /// <summary>Large.</summary>
    Lg,
}

/// <summary>The properties that the design system adds to the controls of WinUI.</summary>
public static partial class Cf
{
    static DependencyProperty Register(string name, Type type, object? defaultValue, PropertyChangedCallback? changed = null) =>
        DependencyProperty.RegisterAttached(name, type, typeof(Cf), new(defaultValue, changed));

    /// <summary>The variant of a button. A HyperlinkButton with a variant looks like a button.</summary>
    public static readonly DependencyProperty VariantProperty =
        Register("Variant", typeof(object), null, (target, _) => ApplyStyle(target));

    /// <summary>The size of a control or of the text of a TextBlock.</summary>
    public static readonly DependencyProperty SizeProperty =
        Register("Size", typeof(object), null, (target, _) => ApplyStyle(target));

    /// <summary>
    /// Shows a spinner and disables the button. The button keeps the focus. While it is true, do not set IsEnabled.
    /// </summary>
    public static readonly DependencyProperty IsLoadingProperty =
        Register("IsLoading", typeof(bool), false, OnLoadingChanged);

    /// <summary>An icon or a short text before the content of a Button.</summary>
    public static readonly DependencyProperty StartIconProperty = Register("StartIcon", typeof(object), null);

    /// <summary>An icon or a short text after the content of a Button.</summary>
    public static readonly DependencyProperty EndIconProperty = Register("EndIcon", typeof(object), null);

    /// <summary>Content before the text of a field, inside the border.</summary>
    public static readonly DependencyProperty LeadingProperty = Register("Leading", typeof(object), null);

    /// <summary>Content after the text of a field, inside the border.</summary>
    public static readonly DependencyProperty TrailingProperty = Register("Trailing", typeof(object), null);

    /// <summary>Shows the number of characters and the MaxLength of a TextBox.</summary>
    public static readonly DependencyProperty ShowCountProperty = Register("ShowCount", typeof(bool), false);

    /// <summary>What assistive technology reads before the number of characters that are left.</summary>
    public static readonly DependencyProperty CountLabelProperty = Register("CountLabel", typeof(string), "Characters left");

    /// <summary>The error of a field or a choice. In a field it replaces the Description.</summary>
    public static readonly DependencyProperty ErrorProperty =
        Register("Error", typeof(string), "", OnErrorChanged);

    /// <summary>More text for a control without a Description of its own: a choice, a Slider, a TimePicker, or RadioButtons.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register("Description", typeof(string), "");

    /// <summary>Marks the Header of a field and tells assistive technology that the field is required.</summary>
    public static readonly DependencyProperty IsRequiredProperty =
        Register("IsRequired", typeof(bool), false, OnRequiredChanged);

    /// <summary>The density of an element and its children, or of a flyout. The default is the density of the application.</summary>
    public static readonly DependencyProperty DensityProperty =
        Register("Density", typeof(object), null, OnDensityChanged);

#pragma warning disable CS1591 // The properties have the documentation.
    public static CfVariant GetVariant(ButtonBase element) => (CfVariant)(element.GetValue(VariantProperty) ?? CfVariant.Primary);
    public static void SetVariant(ButtonBase element, CfVariant value) => element.SetValue(VariantProperty, value);
    public static CfSize GetSize(DependencyObject element) => (CfSize)(element.GetValue(SizeProperty) ?? CfSize.Md);
    public static void SetSize(DependencyObject element, CfSize value) => element.SetValue(SizeProperty, value);
    public static bool GetIsLoading(ButtonBase element) => (bool)element.GetValue(IsLoadingProperty);
    public static void SetIsLoading(ButtonBase element, bool value) => element.SetValue(IsLoadingProperty, value);
    public static object? GetStartIcon(ButtonBase element) => element.GetValue(StartIconProperty);
    public static void SetStartIcon(ButtonBase element, object? value) => element.SetValue(StartIconProperty, value);
    public static object? GetEndIcon(ButtonBase element) => element.GetValue(EndIconProperty);
    public static void SetEndIcon(ButtonBase element, object? value) => element.SetValue(EndIconProperty, value);
    public static object? GetLeading(Control element) => element.GetValue(LeadingProperty);
    public static void SetLeading(Control element, object? value) => element.SetValue(LeadingProperty, value);
    public static object? GetTrailing(Control element) => element.GetValue(TrailingProperty);
    public static void SetTrailing(Control element, object? value) => element.SetValue(TrailingProperty, value);
    public static bool GetShowCount(TextBox element) => (bool)element.GetValue(ShowCountProperty);
    public static void SetShowCount(TextBox element, bool value) => element.SetValue(ShowCountProperty, value);
    public static string GetCountLabel(TextBox element) => (string)element.GetValue(CountLabelProperty);
    public static void SetCountLabel(TextBox element, string value) => element.SetValue(CountLabelProperty, value);
    public static string GetError(Control element) => (string)element.GetValue(ErrorProperty);
    public static void SetError(Control element, string? value) => element.SetValue(ErrorProperty, value ?? "");
    public static string GetDescription(Control element) => (string)element.GetValue(DescriptionProperty);
    public static void SetDescription(Control element, string? value) => element.SetValue(DescriptionProperty, value ?? "");
    public static bool GetIsRequired(Control element) => (bool)element.GetValue(IsRequiredProperty);
    public static void SetIsRequired(Control element, bool value) => element.SetValue(IsRequiredProperty, value);
    public static CfDensity? GetDensity(DependencyObject element) => (CfDensity?)element.GetValue(DensityProperty);
    public static void SetDensity(DependencyObject element, CfDensity? value) => element.SetValue(DensityProperty, value);
#pragma warning restore CS1591

    /// <summary>The names of the styles. The first one that the style of the application has is used.</summary>
    static string[] StyleKeys(DependencyObject target)
    {
        var size = target.GetValue(SizeProperty) as CfSize? ?? CfSize.Md;
        var variant = target.GetValue(VariantProperty) as CfVariant?;
        return target switch
        {
            ButtonBase button when GetIsIconOnly(button) => [$"CfIconButton{variant ?? CfVariant.Secondary}{size}Style"],
            Button => [$"CfButton{variant ?? CfVariant.Primary}{size}Style"],
            // The system style has the templates of WinUI for a Button, and its own for the other buttons.
            CheckBox => [$"CfCheckbox{size}Style"],
            RadioButton => [$"CfRadio{size}Style"],
            ToggleButton or HyperlinkButton when variant is not null =>
                [$"CfAnyButton{variant}{size}Style", $"CfButton{variant}{size}Style"],
            HyperlinkButton => ["CfLinkStyle"],
            TextBlock text when GetHeading(text) > 0 => [$"CfHeading{HeadingStep(text)}Style"],
            TextBlock => [$"CfText{size}Style"],
            ProgressRing => [$"CfSpinner{size}Style"],
            TextBox => [$"CfTextField{size}Style"],
            PasswordBox => [$"CfPasswordInput{size}Style"],
            AutoSuggestBox => [$"CfSearchField{size}Style"],
            NumberBox => [$"CfNumberField{size}Style"],
            ComboBox => [$"CfSelect{size}Style"],
            CalendarDatePicker => [$"CfDateField{size}Style"],
            TimePicker => [$"CfTimeField{size}Style"],
            ToggleSwitch => [$"CfSwitch{size}Style"],
            CfColorField => [$"CfColorField{size}Style"],
            PersonPicture => [$"CfAvatar{size}Style"],
            _ => [],
        };
    }

    /// <summary>A group gives its choices a style. A choice with a style from the application keeps it.</summary>
    internal static void UseStyle(FrameworkElement element, string key)
    {
        var own = element.ReadLocalValue(FrameworkElement.StyleProperty);
        if (own != DependencyProperty.UnsetValue && own != element.GetValue(GroupStyleProperty)) return;
        if (!Application.Current.Resources.TryGetValue(key, out var style)) return;
        element.SetValue(GroupStyleProperty, style);
        element.Style = (Style)style;
    }

    static readonly DependencyProperty GroupStyleProperty = Register("GroupStyle", typeof(Style), null);

    static void ApplyStyle(DependencyObject target)
    {
        (target as ICfLook)?.UpdateLook();
        ApplyOverlaySize(target);
        var keys = StyleKeys(target);
        // Only icon buttons, toggle groups, and texts have an extra small size.
        foreach (var key in keys.Concat(keys.Select(key => key.Replace("XsStyle", "SmStyle"))))
        {
            if (!Application.Current.Resources.TryGetValue(key, out var style)) continue;
            ((FrameworkElement)target).Style = (Style)style;
            ApplyRows(target);
            return;
        }
    }

    static readonly DependencyProperty EnabledBeforeLoadingProperty =
        Register("EnabledBeforeLoading", typeof(bool), true);

    static void OnLoadingChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not ButtonBase button) return;
        if ((bool)args.NewValue)
        {
            button.SetValue(EnabledBeforeLoadingProperty, button.IsEnabled);
            button.AllowFocusWhenDisabled = true;
            button.IsEnabled = false;
        }
        else
        {
            button.IsEnabled = (bool)button.GetValue(EnabledBeforeLoadingProperty);
            button.ClearValue(FrameworkElement.AllowFocusWhenDisabledProperty);
        }
    }

    static void OnErrorChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        var valid = string.IsNullOrEmpty((string)args.NewValue);
        AutomationProperties.SetIsDataValidForForm(target, valid);
        CfTemplate.SetErrorVisibility(target, valid ? Visibility.Collapsed : Visibility.Visible);
        if (target is RadioButtons) UpdateRadios(target);
    }

    /// <summary>The RadioButtons of a group with an error have the border of an error.</summary>
    static void UpdateRadios(DependencyObject root)
    {
        if (root is RadioButtons { IsLoaded: false } group)
        {
            group.Loaded -= OnRadiosLoaded;
            group.Loaded += OnRadiosLoaded;
            return;
        }
        Walk(root, CfTemplate.GetErrorVisibility(root));

        static void OnRadiosLoaded(object sender, RoutedEventArgs args) => UpdateRadios((DependencyObject)sender);

        static void Walk(DependencyObject parent, Visibility visibility)
        {
            for (var index = 0; index < VisualTreeHelper.GetChildrenCount(parent); index++)
            {
                var child = VisualTreeHelper.GetChild(parent, index);
                if (child is RadioButton) CfTemplate.SetGroupErrorVisibility(child, visibility);
                else Walk(child, visibility);
            }
        }
    }

    static void OnRequiredChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        AutomationProperties.SetIsRequiredForForm(target, (bool)args.NewValue);
        CfTemplate.SetRequiredVisibility(target, (bool)args.NewValue ? Visibility.Visible : Visibility.Collapsed);
    }

    /// <summary>The density resources of one element. A type of its own makes it possible to find them again.</summary>
    internal sealed partial class DensityResources : ResourceDictionary;

    static void OnDensityChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        switch (target)
        {
            case FrameworkElement element:
                ApplyDensity(element, (CfDensity?)args.NewValue);
                break;
            case MenuFlyout menu when args.OldValue is null:
                menu.Opened += (_, _) => ApplyDensityToMenu(menu);
                break;
            case FlyoutBase flyout when args.OldValue is null:
                flyout.Opening += (_, _) => ApplyDensityToFlyout(flyout);
                break;
        }
    }

    static void ApplyDensity(FrameworkElement element, CfDensity? density)
    {
        var merged = element.Resources.MergedDictionaries;
        foreach (var old in merged.OfType<DensityResources>().ToArray()) merged.Remove(old);
        if (density is { } value)
        {
            var resources = new DensityResources();
            resources.MergedDictionaries.Add(CfTheme.Load($"Density.{value}"));
            merged.Add(resources);
        }
        if (element.IsLoaded) CfTheme.Refresh(element);
    }

    static void ApplyDensityToFlyout(FlyoutBase flyout)
    {
        if (flyout is Flyout { Content: FrameworkElement content }) ApplyDensity(content, GetDensity(flyout));
    }
}
