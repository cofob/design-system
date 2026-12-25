using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery;

/// <summary>A title and the example under it.</summary>
public sealed partial class Example : ContentControl
{
    public static readonly DependencyProperty TitleProperty =
        DependencyProperty.Register(nameof(Title), typeof(string), typeof(Example), new(""));

    public Example() => DefaultStyleKey = typeof(Example);

    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }
}
