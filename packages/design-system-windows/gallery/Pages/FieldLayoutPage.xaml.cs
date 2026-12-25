namespace Cofob.Gallery.Pages;

public sealed partial class FieldLayoutPage : GalleryPage
{
    public FieldLayoutPage() => InitializeComponent();

    protected override void Ready()
    {
        Date.Date = new DateTimeOffset(new DateTime(2026, 8, 1));
        Time.SelectedTime = new(9, 30, 0);
    }
}
