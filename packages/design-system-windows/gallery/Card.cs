using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery;

/// <summary>A surface with a border for the content of an example.</summary>
public sealed partial class Card : ContentControl
{
    public Card() => DefaultStyleKey = typeof(Card);
}
