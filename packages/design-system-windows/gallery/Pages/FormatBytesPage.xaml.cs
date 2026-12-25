using Cofob.DesignSystem;
using System.Globalization;

namespace Cofob.Gallery.Pages;

public sealed partial class FormatBytesPage : GalleryPage
{
    public FormatBytesPage() => InitializeComponent();

    string French => CfFormat.Bytes(1536000, false, CultureInfo.GetCultureInfo("fr"));
}
