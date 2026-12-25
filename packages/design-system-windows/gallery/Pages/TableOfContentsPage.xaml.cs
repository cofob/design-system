using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class TableOfContentsPage : GalleryPage
{
    public TableOfContentsPage() => InitializeComponent();

    protected override void Ready() => Report.ActiveItem = Report.Items[0];

    void ShowSection(object? sender, CfTableOfContentsItem? item) => Section.Text = $"Section: {item?.Label ?? "none"}";
}
