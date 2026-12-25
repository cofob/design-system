using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>The properties of <see cref="Cf"/> for code: <c>new Button { Content = "Delete", Variant = CfVariant.Danger }</c>.</summary>
public static class CfExtensions
{
    extension(Button button)
    {
        /// <inheritdoc cref="Cf.VariantProperty"/>
        public CfVariant Variant { get => Cf.GetVariant(button); set => Cf.SetVariant(button, value); }

        /// <inheritdoc cref="Cf.IsLoadingProperty"/>
        public bool IsLoading { get => Cf.GetIsLoading(button); set => Cf.SetIsLoading(button, value); }

        /// <inheritdoc cref="Cf.StartIconProperty"/>
        public object? StartIcon { get => Cf.GetStartIcon(button); set => Cf.SetStartIcon(button, value); }

        /// <inheritdoc cref="Cf.EndIconProperty"/>
        public object? EndIcon { get => Cf.GetEndIcon(button); set => Cf.SetEndIcon(button, value); }
    }

    extension(Control control)
    {
        /// <inheritdoc cref="Cf.SizeProperty"/>
        public CfSize Size { get => Cf.GetSize(control); set => Cf.SetSize(control, value); }

        /// <inheritdoc cref="Cf.ErrorProperty"/>
        public string Error { get => Cf.GetError(control); set => Cf.SetError(control, value); }
    }

    extension(TextBox textBox)
    {
        /// <inheritdoc cref="Cf.LeadingProperty"/>
        public object? Leading { get => Cf.GetLeading(textBox); set => Cf.SetLeading(textBox, value); }

        /// <inheritdoc cref="Cf.TrailingProperty"/>
        public object? Trailing { get => Cf.GetTrailing(textBox); set => Cf.SetTrailing(textBox, value); }

        /// <inheritdoc cref="Cf.IsRequiredProperty"/>
        public bool IsRequired { get => Cf.GetIsRequired(textBox); set => Cf.SetIsRequired(textBox, value); }
    }

    extension(ToggleSwitch toggle)
    {
        /// <inheritdoc cref="Cf.DescriptionProperty"/>
        public string Description { get => Cf.GetDescription(toggle); set => Cf.SetDescription(toggle, value); }
    }

    extension(FrameworkElement element)
    {
        /// <inheritdoc cref="Cf.DensityProperty"/>
        public CfDensity? Density { get => Cf.GetDensity(element); set => Cf.SetDensity(element, value); }
    }
}
