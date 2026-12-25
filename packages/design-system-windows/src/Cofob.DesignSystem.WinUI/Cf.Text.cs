using System.Text.RegularExpressions;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.DesignSystem;

/// <summary>The size of a heading.</summary>
public enum CfHeadingSize
{
    /// <summary>The size of level 6.</summary>
    Sm,

    /// <summary>The size of level 5.</summary>
    Md,

    /// <summary>The size of level 4.</summary>
    Lg,

    /// <summary>The size of level 3.</summary>
    Xl,

    /// <summary>The size of level 2.</summary>
    Xxl,
}

/// <summary>The color of a text or an icon.</summary>
public enum CfTone
{
    /// <summary>The color of the control.</summary>
    Default,

    /// <summary>Less important text.</summary>
    Muted,

    /// <summary>The least important text.</summary>
    Subtle,

    /// <summary>The accent color.</summary>
    Accent,

    /// <summary>Information.</summary>
    Info,

    /// <summary>Success.</summary>
    Success,

    /// <summary>A warning.</summary>
    Warning,

    /// <summary>An error or an action that deletes data.</summary>
    Danger,
}

/// <summary>When a link has an underline.</summary>
public enum CfUnderline
{
    /// <summary>Under the pointer and with the keyboard focus.</summary>
    Hover,

    /// <summary>Always.</summary>
    Always,

    /// <summary>Never.</summary>
    None,
}

public static partial class Cf
{
    /// <summary>The level of a heading from 1 to 6. It sets the style and the level for assistive technology.</summary>
    public static readonly DependencyProperty HeadingProperty = Register("Heading", typeof(int), 0, OnHeadingChanged);

    /// <summary>The size of a heading, if it is not the size of the level.</summary>
    public static readonly DependencyProperty HeadingSizeProperty =
        Register("HeadingSize", typeof(object), null, (target, _) => ApplyStyle(target));

    /// <summary>The color of a TextBlock, an icon button, or a quiet link.</summary>
    public static readonly DependencyProperty ToneProperty = Register("Tone", typeof(object), null, OnToneChanged);

    /// <summary>When a HyperlinkButton has an underline.</summary>
    public static readonly DependencyProperty UnderlineProperty = Register("Underline", typeof(CfUnderline), CfUnderline.Hover);

    /// <summary>A HyperlinkButton with the color of the text and an underline.</summary>
    public static readonly DependencyProperty IsQuietProperty = Register("IsQuiet", typeof(bool), false, OnQuietChanged);

    /// <summary>Shows an icon after the text of a HyperlinkButton that opens another application.</summary>
    public static readonly DependencyProperty IsExternalProperty = Register("IsExternal", typeof(bool), false);

    /// <summary>Marks each place in the text of a TextBlock that is equal to this text.</summary>
    public static readonly DependencyProperty HighlightProperty = Register("Highlight", typeof(string), "", OnHighlightChanged);

    /// <summary>Highlight finds only text with the same capital letters.</summary>
    public static readonly DependencyProperty IsHighlightCaseSensitiveProperty =
        Register("IsHighlightCaseSensitive", typeof(bool), false, (target, _) => ApplyHighlight(target));

#pragma warning disable CS1591 // The properties have the documentation.
    public static int GetHeading(TextBlock element) => (int)element.GetValue(HeadingProperty);
    public static void SetHeading(TextBlock element, int value) => element.SetValue(HeadingProperty, value);
    public static CfHeadingSize? GetHeadingSize(TextBlock element) => (CfHeadingSize?)element.GetValue(HeadingSizeProperty);
    public static void SetHeadingSize(TextBlock element, CfHeadingSize? value) => element.SetValue(HeadingSizeProperty, value);
    public static CfTone GetTone(FrameworkElement element) => (CfTone)(element.GetValue(ToneProperty) ?? CfTone.Default);
    public static void SetTone(FrameworkElement element, CfTone value) => element.SetValue(ToneProperty, value);
    public static CfUnderline GetUnderline(HyperlinkButton element) => (CfUnderline)element.GetValue(UnderlineProperty);
    public static void SetUnderline(HyperlinkButton element, CfUnderline value) => element.SetValue(UnderlineProperty, value);
    public static bool GetIsQuiet(HyperlinkButton element) => (bool)element.GetValue(IsQuietProperty);
    public static void SetIsQuiet(HyperlinkButton element, bool value) => element.SetValue(IsQuietProperty, value);
    public static bool GetIsExternal(HyperlinkButton element) => (bool)element.GetValue(IsExternalProperty);
    public static void SetIsExternal(HyperlinkButton element, bool value) => element.SetValue(IsExternalProperty, value);
    public static string GetHighlight(TextBlock element) => (string)element.GetValue(HighlightProperty);
    public static void SetHighlight(TextBlock element, string? value) => element.SetValue(HighlightProperty, value ?? "");
    public static bool GetIsHighlightCaseSensitive(TextBlock element) => (bool)element.GetValue(IsHighlightCaseSensitiveProperty);
    public static void SetIsHighlightCaseSensitive(TextBlock element, bool value) => element.SetValue(IsHighlightCaseSensitiveProperty, value);
#pragma warning restore CS1591

    static int HeadingStep(TextBlock text) => GetHeadingSize(text) is { } size ? 6 - (int)size : GetHeading(text);

    static void OnHeadingChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        AutomationProperties.SetHeadingLevel(target, (AutomationHeadingLevel)(int)args.NewValue);
        ApplyStyle(target);
    }

    static CfColor? ToneColor(CfTone tone) => tone switch
    {
        CfTone.Muted => CfColor.TextMuted,
        CfTone.Subtle => CfColor.TextSubtle,
        CfTone.Accent => CfColor.Accent,
        CfTone.Info => CfColor.Info,
        CfTone.Success => CfColor.Success,
        CfTone.Warning => CfColor.Warning,
        CfTone.Danger => CfColor.Danger,
        _ => null,
    };

    static void OnToneChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is TextBlock block && target.GetValue(SizeProperty) is null && GetHeading(block) == 0) ApplyStyle(target);
        if (target is ICfLook look)
        {
            look.UpdateLook();
            return;
        }
        var element = (FrameworkElement)target;
        if (target is MenuFlyoutItem item)
        {
            UseStyle(item, (CfTone)(args.NewValue ?? CfTone.Default) == CfTone.Danger ? "CfMenuItemDangerStyle" : "CfMenuItemStyle");
            return;
        }
        if (target is InfoBar bar)
        {
            UpdateAlertTone(bar);
            return;
        }
        var property = element switch
        {
            TextBlock => TextBlock.ForegroundProperty,
            IconElement => IconElement.ForegroundProperty,
            Control => Control.ForegroundProperty,
            _ => null,
        };
        if (property is null) return;
        if (ToneColor((CfTone)(args.NewValue ?? CfTone.Default)) is { } color) element.SetBrush(property, color);
        else element.ClearResource(property);
    }

    /// <summary>WinUI has no severity for a neutral or an accent message.</summary>
    static void UpdateAlertTone(InfoBar bar)
    {
        DependencyProperty[] properties = [Control.BackgroundProperty, Control.BorderBrushProperty, Control.ForegroundProperty];
        foreach (var property in properties) bar.ClearResource(property);
        if (bar.GetValue(ToneProperty) is not CfTone tone) return;
        var (text, surface, border) = CfTones.Colors(tone);
        if (tone is CfTone.Default or CfTone.Muted or CfTone.Subtle) text = CfColor.Text;
        bar.SetBrush(Control.BackgroundProperty, surface).SetBrush(Control.BorderBrushProperty, border).SetBrush(Control.ForegroundProperty, text);
    }

    static void OnQuietChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        var link = (HyperlinkButton)target;
        if (link.GetValue(ToneProperty) is not null) return;
        if ((bool)args.NewValue) link.SetBrush(Control.ForegroundProperty, CfColor.Text);
        else link.ClearResource(Control.ForegroundProperty);
    }

    static readonly DependencyProperty FollowsTextProperty = Register("FollowsText", typeof(bool), false);

    static void OnHighlightChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not TextBlock text) return;
        if (!(bool)text.GetValue(FollowsTextProperty))
        {
            text.SetValue(FollowsTextProperty, true);
            text.RegisterPropertyChangedCallback(TextBlock.TextProperty, (_, _) => ApplyHighlight(text));
            text.ActualThemeChanged += (_, _) => ApplyHighlight(text);
            text.Loaded += (_, _) => ApplyHighlight(text);
        }
        ApplyHighlight(text);
    }

    static void ApplyHighlight(DependencyObject target)
    {
        if (target is not TextBlock text) return;
        text.TextHighlighters.Clear();
        var query = GetHighlight(text);
        if (query.Length == 0) return;
        var options = GetIsHighlightCaseSensitive(text) ? RegexOptions.CultureInvariant : RegexOptions.CultureInvariant | RegexOptions.IgnoreCase;
        var highlighter = new TextHighlighter
        {
            Background = (Microsoft.UI.Xaml.Media.Brush)CfResources.Find(text, "CfMarkerBrush"),
            Foreground = (Microsoft.UI.Xaml.Media.Brush)CfResources.Find(text, "CfMarkerContrastBrush"),
        };
        foreach (Match match in Regex.Matches(text.Text, Regex.Escape(query), options))
        {
            highlighter.Ranges.Add(new() { StartIndex = match.Index, Length = match.Length });
        }
        if (highlighter.Ranges.Count > 0) text.TextHighlighters.Add(highlighter);
    }
}
