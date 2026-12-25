namespace Cofob.Gallery.Pages;

public sealed partial class FieldRowPage : GalleryPage
{
    public FieldRowPage() => InitializeComponent();

    protected override void Ready()
    {
        First.Date = Day(1);
        Last.Date = Day(9);
        Arrival.Date = Day(4);
        Departure.Date = Day(2);
    }

    static DateTimeOffset Day(int day) => new(new DateTime(2026, 8, day));
}
