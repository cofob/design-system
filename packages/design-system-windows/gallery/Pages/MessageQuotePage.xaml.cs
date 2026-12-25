namespace Cofob.Gallery.Pages;

public sealed partial class MessageQuotePage : GalleryPage
{
    public MessageQuotePage() => InitializeComponent();

    void Open(object? sender, EventArgs args) => Status.Text = "Opened";

    void Remove(object? sender, EventArgs args) => Status.Text = "Removed";
}
