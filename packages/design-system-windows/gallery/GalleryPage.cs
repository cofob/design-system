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
        Panel = new() { MaxWidth = 720, Spacing = 24, Padding = new(24), VerticalAlignment = VerticalAlignment.Top };
        // The direct content of a ScrollViewer moves to the side if its MaxWidth is wider than its parts.
        Content = new ScrollViewer { Content = new Grid { Children = { Panel } } };
        Examples.CollectionChanged += (_, args) =>
        {
            foreach (UIElement example in args.NewItems ?? Array.Empty<UIElement>()) Panel.Children.Add(example);
        };
        Loaded += (_, _) => Ready();
    }

    /// <summary>The values that XAML cannot set.</summary>
    protected virtual void Ready()
    {
    }

    /// <summary>Pages with a layout for a wide window need more than the default of 720.</summary>
    public double PanelWidth { get => Panel.MaxWidth; set => Panel.MaxWidth = value; }

    /// <summary>Opens the lists for their picture.</summary>
    public virtual void ShowPopup()
    {
    }

    /// <summary>The controls in the picture of the states.</summary>
    public virtual IEnumerable<Func<Control>> States() => [];

    public ObservableCollection<UIElement> Examples { get; } = [];

    /// <summary>The part of the page that a screenshot shows.</summary>
    public StackPanel Panel { get; }
}
