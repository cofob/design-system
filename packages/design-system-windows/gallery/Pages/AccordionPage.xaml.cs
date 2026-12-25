using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class AccordionPage : GalleryPage
{
    public AccordionPage() => InitializeComponent();

    void Opened(Expander sender, ExpanderExpandingEventArgs args) => Show();

    void Closed(Expander sender, ExpanderCollapsedEventArgs args) => Show();

    void Show()
    {
        // The events come while the page loads, too.
        if (State is null) return;
        var open = ((Expander[])[Shipping, Returns]).Where(item => item.IsExpanded).Select(item => $"{item.Header}").ToArray();
        State.Text = open.Length > 0 ? $"Open: {string.Join(", ", open)}" : "Open: none";
    }
}
