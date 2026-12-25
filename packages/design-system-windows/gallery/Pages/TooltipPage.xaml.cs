using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class TooltipPage : GalleryPage
{
    public TooltipPage() => InitializeComponent();

    public override Action[] Popups() =>
    [
        () => Open("Archived notes stay searchable"),
        () => Open("All services work. The last change was three days ago, and it took two minutes."),
    ];

    void Open(string text)
    {
        var tip = new ToolTip { Content = text };
        ToolTipService.SetToolTip(TopButton, tip);
        tip.IsOpen = true;
    }
}
