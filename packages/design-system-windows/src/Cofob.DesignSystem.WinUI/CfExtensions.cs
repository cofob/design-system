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

        /// <inheritdoc cref="Cf.LoadingProperty"/>
        public bool Loading { get => Cf.GetLoading(button); set => Cf.SetLoading(button, value); }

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

    extension(TextBox field)
    {
        /// <inheritdoc cref="Cf.LeadingProperty"/>
        public object? Leading { get => Cf.GetLeading(field); set => Cf.SetLeading(field, value); }

        /// <inheritdoc cref="Cf.TrailingProperty"/>
        public object? Trailing { get => Cf.GetTrailing(field); set => Cf.SetTrailing(field, value); }

        /// <inheritdoc cref="Cf.RequiredProperty"/>
        public bool Required { get => Cf.GetRequired(field); set => Cf.SetRequired(field, value); }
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
