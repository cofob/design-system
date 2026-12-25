using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.DesignSystem;

/// <summary>The properties of <see cref="Cf"/> for code: <c>new Button { Content = "Delete", Variant = CfVariant.Danger }</c>.</summary>
public static class CfExtensions
{
    extension(ButtonBase buttonBase)
    {
        /// <inheritdoc cref="Cf.VariantProperty"/>
        public CfVariant Variant { get => Cf.GetVariant(buttonBase); set => Cf.SetVariant(buttonBase, value); }

        /// <inheritdoc cref="Cf.IsLoadingProperty"/>
        public bool IsLoading { get => Cf.GetIsLoading(buttonBase); set => Cf.SetIsLoading(buttonBase, value); }

        /// <inheritdoc cref="Cf.StartIconProperty"/>
        public object? StartIcon { get => Cf.GetStartIcon(buttonBase); set => Cf.SetStartIcon(buttonBase, value); }

        /// <inheritdoc cref="Cf.EndIconProperty"/>
        public object? EndIcon { get => Cf.GetEndIcon(buttonBase); set => Cf.SetEndIcon(buttonBase, value); }

        /// <inheritdoc cref="Cf.IsIconOnlyProperty"/>
        public bool IsIconOnly { get => Cf.GetIsIconOnly(buttonBase); set => Cf.SetIsIconOnly(buttonBase, value); }
    }

    extension(FrameworkElement frameworkElement)
    {
        /// <inheritdoc cref="Cf.SizeProperty"/>
        public CfSize Size { get => Cf.GetSize(frameworkElement); set => Cf.SetSize(frameworkElement, value); }

        /// <inheritdoc cref="Cf.DensityProperty"/>
        public CfDensity? Density { get => Cf.GetDensity(frameworkElement); set => Cf.SetDensity(frameworkElement, value); }

        /// <inheritdoc cref="Cf.ToneProperty"/>
        public CfTone Tone { get => Cf.GetTone(frameworkElement); set => Cf.SetTone(frameworkElement, value); }
    }

    extension(Control control)
    {
        /// <inheritdoc cref="Cf.LeadingProperty"/>
        public object? Leading { get => Cf.GetLeading(control); set => Cf.SetLeading(control, value); }

        /// <inheritdoc cref="Cf.TrailingProperty"/>
        public object? Trailing { get => Cf.GetTrailing(control); set => Cf.SetTrailing(control, value); }

        /// <inheritdoc cref="Cf.ErrorProperty"/>
        public string Error { get => Cf.GetError(control); set => Cf.SetError(control, value); }

        /// <inheritdoc cref="Cf.DescriptionProperty"/>
        public string Description { get => Cf.GetDescription(control); set => Cf.SetDescription(control, value); }

        /// <inheritdoc cref="Cf.IsRequiredProperty"/>
        public bool IsRequired { get => Cf.GetIsRequired(control); set => Cf.SetIsRequired(control, value); }

        /// <inheritdoc cref="Cf.BadgeProperty"/>
        public object? Badge { get => Cf.GetBadge(control); set => Cf.SetBadge(control, value); }

        /// <inheritdoc cref="Cf.BadgeLabelProperty"/>
        public string BadgeLabel { get => Cf.GetBadgeLabel(control); set => Cf.SetBadgeLabel(control, value); }
    }

    extension(TextBox textBox)
    {
        /// <inheritdoc cref="Cf.ShowCountProperty"/>
        public bool ShowCount { get => Cf.GetShowCount(textBox); set => Cf.SetShowCount(textBox, value); }

        /// <inheritdoc cref="Cf.CountLabelProperty"/>
        public string CountLabel { get => Cf.GetCountLabel(textBox); set => Cf.SetCountLabel(textBox, value); }

        /// <inheritdoc cref="Cf.RowsProperty"/>
        public int Rows { get => Cf.GetRows(textBox); set => Cf.SetRows(textBox, value); }

        /// <inheritdoc cref="Cf.MaxRowsProperty"/>
        public int MaxRows { get => Cf.GetMaxRows(textBox); set => Cf.SetMaxRows(textBox, value); }
    }

    extension(TextBlock textBlock)
    {
        /// <inheritdoc cref="Cf.RelativeTimeProperty"/>
        public DateTimeOffset? RelativeTime { get => Cf.GetRelativeTime(textBlock); set => Cf.SetRelativeTime(textBlock, value); }

        /// <inheritdoc cref="Cf.HeadingProperty"/>
        public int Heading { get => Cf.GetHeading(textBlock); set => Cf.SetHeading(textBlock, value); }

        /// <inheritdoc cref="Cf.HeadingSizeProperty"/>
        public CfHeadingSize? HeadingSize { get => Cf.GetHeadingSize(textBlock); set => Cf.SetHeadingSize(textBlock, value); }

        /// <inheritdoc cref="Cf.HighlightProperty"/>
        public string Highlight { get => Cf.GetHighlight(textBlock); set => Cf.SetHighlight(textBlock, value); }

        /// <inheritdoc cref="Cf.IsHighlightCaseSensitiveProperty"/>
        public bool IsHighlightCaseSensitive { get => Cf.GetIsHighlightCaseSensitive(textBlock); set => Cf.SetIsHighlightCaseSensitive(textBlock, value); }
    }

    extension(PasswordBox passwordBox)
    {
        /// <inheritdoc cref="Cf.RevealLabelProperty"/>
        public string RevealLabel { get => Cf.GetRevealLabel(passwordBox); set => Cf.SetRevealLabel(passwordBox, value); }
    }

    extension(Slider slider)
    {
        /// <inheritdoc cref="Cf.ShowValueProperty"/>
        public bool ShowValue { get => Cf.GetShowValue(slider); set => Cf.SetShowValue(slider, value); }

        /// <inheritdoc cref="Cf.ValueFormatProperty"/>
        public string ValueFormat { get => Cf.GetValueFormat(slider); set => Cf.SetValueFormat(slider, value); }
    }

    extension(NumberBox numberBox)
    {
        /// <inheritdoc cref="Cf.IsScrubEnabledProperty"/>
        public bool IsScrubEnabled { get => Cf.GetIsScrubEnabled(numberBox); set => Cf.SetIsScrubEnabled(numberBox, value); }

        /// <inheritdoc cref="Cf.MaxFractionDigitsProperty"/>
        public int MaxFractionDigits { get => Cf.GetMaxFractionDigits(numberBox); set => Cf.SetMaxFractionDigits(numberBox, value); }
    }

    extension(StackPanel stackPanel)
    {
        /// <inheritdoc cref="Cf.GapProperty"/>
        public CfGap? Gap { get => Cf.GetGap(stackPanel); set => Cf.SetGap(stackPanel, value); }
    }

    extension(ContentDialog contentDialog)
    {
        /// <inheritdoc cref="Cf.CloseLabelProperty"/>
        public string CloseLabel { get => Cf.GetCloseLabel(contentDialog); set => Cf.SetCloseLabel(contentDialog, value); }
    }

    extension(HyperlinkButton hyperlinkButton)
    {
        /// <inheritdoc cref="Cf.UnderlineProperty"/>
        public CfUnderline Underline { get => Cf.GetUnderline(hyperlinkButton); set => Cf.SetUnderline(hyperlinkButton, value); }

        /// <inheritdoc cref="Cf.IsQuietProperty"/>
        public bool IsQuiet { get => Cf.GetIsQuiet(hyperlinkButton); set => Cf.SetIsQuiet(hyperlinkButton, value); }

        /// <inheritdoc cref="Cf.IsExternalProperty"/>
        public bool IsExternal { get => Cf.GetIsExternal(hyperlinkButton); set => Cf.SetIsExternal(hyperlinkButton, value); }
    }
}
