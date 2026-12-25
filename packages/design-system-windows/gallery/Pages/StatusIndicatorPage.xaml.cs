using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class StatusIndicatorPage : GalleryPage
{
    public StatusIndicatorPage() => InitializeComponent();

    Branch[] Services { get; } =
    [
        new("Website", "Operational", CfTone.Success), new("API", "Slow responses", CfTone.Warning), new("Email", "Down", CfTone.Danger),
    ];
}
