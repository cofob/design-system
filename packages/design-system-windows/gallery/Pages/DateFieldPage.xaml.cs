using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class DateFieldPage : GalleryPage
{
    public DateFieldPage() => InitializeComponent();

    static DateTimeOffset Day(int year, int month, int day) => new(year, month, day, 12, 0, 0, TimeSpan.Zero);

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CalendarDatePicker { Date = Day(2026, 8, 10), Width = 120 };
    }

    protected override void Ready()
    {
        Delivery.MinDate = Day(2026, 8, 3);
        Delivery.MaxDate = Day(2026, 8, 28);
        Delivery.Date = Day(2026, 8, 10);
        Birthday.Date = Day(2030, 1, 1);
        CheckOut.Date = Day(2026, 8, 14);
        CheckIn.Date = Day(2026, 8, 10);
    }

    void MoveEnd(CalendarDatePicker sender, CalendarDatePickerDateChangedEventArgs e)
    {
        if (e.NewDate is not { } start) return;
        CheckOut.MinDate = start;
        if (CheckOut.Date < start) CheckOut.Date = start;
    }
}
