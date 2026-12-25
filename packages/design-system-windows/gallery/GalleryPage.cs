using System.Collections.ObjectModel;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;

namespace Cofob.Gallery;

/// <summary>A page with the examples of one component.</summary>
[ContentProperty(Name = nameof(Examples))]
public partial class GalleryPage : Page
{
    public GalleryPage()
    {
        Panel = new() { MaxWidth = 720, Spacing = 24, Padding = new(24) };
        Content = new ScrollViewer { Content = Panel };
        Examples.CollectionChanged += (_, args) =>
        {
            foreach (UIElement example in args.NewItems ?? Array.Empty<UIElement>()) Panel.Children.Add(example);
        };
    }

    public ObservableCollection<UIElement> Examples { get; } = [];

    /// <summary>The part of the page that a screenshot shows.</summary>
    public StackPanel Panel { get; }
}
