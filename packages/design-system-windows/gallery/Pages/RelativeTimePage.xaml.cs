using Cofob.DesignSystem;
using System.Globalization;

namespace Cofob.Gallery.Pages;

public sealed partial class RelativeTimePage : GalleryPage
{
    public RelativeTimePage() => InitializeComponent();

    // The pictures of the tests do not change with the date.
    DateTimeOffset Backup => DateTimeOffset.Now.AddDays(-6.8 * 365.25);

    string Deployment => CfFormat.RelativeTime(
        DateTimeOffset.Parse("2020-12-20T12:00:00Z", CultureInfo.InvariantCulture),
        DateTimeOffset.Parse("2026-12-23T15:04:00Z", CultureInfo.InvariantCulture));
}
