using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Media.Imaging;

namespace Cofob.Gallery.Pages;

public sealed partial class AttachmentListPage : GalleryPage
{
    public AttachmentListPage()
    {
        InitializeComponent();
        Uploads.RemoveLabel = name => $"Do not send {name}";
        Uploads.RetryLabel = name => $"Upload {name} again";
    }

    public IReadOnlyList<CfAttachment> Files { get; } = new CfAttachment[]
    {
        new("1", "Route.pdf", 48_200),
        new("2", "Heart.webp", 2_100, new BitmapImage(new Uri("ms-appx:///Assets/heart.png"))),
    };

    public IReadOnlyList<CfAttachment> Waiting { get; } = new CfAttachment[]
    {
        new("1", "Plan.zip", Progress: 40),
        new("2", "Minutes.docx", Error: "There is no connection."),
    };

    void Open(object? sender, CfAttachment item) => Opened.Text = $"Opened: {item.Name}";

    void Remove(object? sender, CfAttachment item) => Uploads.Items = Uploads.Items!.Where(other => other.Id != item.Id).ToArray();

    void Retry(object? sender, CfAttachment item) =>
        Uploads.Items = Uploads.Items!.Select(other => other.Id == item.Id ? new CfAttachment(item.Id, item.Name, Progress: 0) : other).ToArray();
}
