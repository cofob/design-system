namespace Cofob.Gallery.Pages;

public sealed record SceneObject(string Name, string Type, string Vertices);

public sealed partial class SplitPage : GalleryPage
{
    public SplitPage() => InitializeComponent();

    SceneObject[] Objects { get; } =
        [new("Cube", "Mesh", "8"), new("Floor", "Mesh", "4"), new("Key light", "Light", "—"), new("Camera", "Camera", "—")];
}
