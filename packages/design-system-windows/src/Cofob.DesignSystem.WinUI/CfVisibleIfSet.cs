using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Data;

namespace Cofob.DesignSystem;

/// <summary>Hides a part of a template that has no content.</summary>
public sealed partial class CfVisibleIfSet : IValueConverter
{
    /// <inheritdoc/>
    public object Convert(object? value, Type targetType, object parameter, string language) =>
        value is null or "" ? Visibility.Collapsed : Visibility.Visible;

    /// <inheritdoc/>
    public object ConvertBack(object value, Type targetType, object parameter, string language) =>
        throw new NotSupportedException();
}
