using Cofob.Gallery.Pages;

namespace Cofob.Gallery;

/// <summary>The pages of the gallery, with the names of the component manifest.</summary>
static class Components
{
    public static readonly (string Name, Func<GalleryPage> Create)[] All =
    [
        ("Button", () => new ButtonPage()),
        ("TextField", () => new TextFieldPage()),
        ("Switch", () => new SwitchPage()),
    ];
}
