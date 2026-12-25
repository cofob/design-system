using Cofob.DesignSystem;
using System.Globalization;

namespace Cofob.Gallery.Pages;

public sealed partial class FormatNumberPage : GalleryPage
{
    public FormatNumberPage() => InitializeComponent();

    string German => CfFormat.Number(1284300.5, "#,##0.###", CultureInfo.GetCultureInfo("de"));
}
