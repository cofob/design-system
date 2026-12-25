using System.Globalization;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The count over the corner of an icon button. The templates of the buttons use it.</summary>
public sealed partial class CfBadgeMark : ContentControl
{
    /// <summary>Creates the badge.</summary>
    public CfBadgeMark() => DefaultStyleKey = typeof(CfBadgeMark);

    /// <summary>The text of a badge: a number over 99 is 99+, and 0 has no badge.</summary>
    internal static string? Text(object? badge) => badge switch
    {
        null or 0 or "0" or false => null,
        true or "True" => "",
        int count and > 99 => "99+",
        string text when int.TryParse(text, CultureInfo.InvariantCulture, out var count) => count > 99 ? "99+" : text,
        IFormattable value => value.ToString(null, CultureInfo.CurrentCulture),
        _ => badge.ToString(),
    };

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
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
        var text = Text(Content);
        Visibility = text is null ? Visibility.Collapsed : Visibility.Visible;
        if (text is null || GetTemplateChild("Text") is not TextBlock label) return;
        label.Text = text;
        VisualStateManager.GoToState(this, text.Length == 0 ? "Dot" : "Count", false);
    }
}
