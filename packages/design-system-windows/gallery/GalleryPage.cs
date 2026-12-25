using System.Collections.ObjectModel;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Automation.Provider;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;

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

    /// <summary>The page with the examples of a component.</summary>
    public static GalleryPage CreatePage(string name) => (GalleryPage)Activator.CreateInstance(Type.GetType($"Cofob.Gallery.Pages.{name}Page")!)!;

    /// <summary>The values that XAML cannot set.</summary>
    protected virtual void Ready()
    {
    }

    /// <summary>Pages with a layout for a wide window need more than the default of 720.</summary>
    public double PanelWidth { get => Panel.MaxWidth; set => Panel.MaxWidth = value; }

    /// <summary>Each action opens a list, a menu, or a dialog for the picture of the popups.</summary>
    public virtual Action[] Popups() => [];

    /// <summary>Presses a button in the template of a dialog. The parts can come later than the event Opened.</summary>
    protected static async void Press(ContentDialog dialog, string part)
    {
        Button? button;
        while ((button = Find()) is null) await Shots.NextFrame();
        ((IInvokeProvider)new ButtonAutomationPeer(button)).Invoke();

        Button? Find() => VisualTreeHelper.GetOpenPopupsForXamlRoot(dialog.XamlRoot).SelectMany(popup => Shots.Descendants(popup.Child))
            .OfType<Button>().FirstOrDefault(button => button.Name == part);
    }

    /// <summary>The controls in the picture of the states.</summary>
    public virtual IEnumerable<Func<Control>> States() => [];

    public ObservableCollection<UIElement> Examples { get; } = [];

    /// <summary>The part of the page that a screenshot shows.</summary>
    public StackPanel Panel { get; }
}
