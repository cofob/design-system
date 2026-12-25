using System.Globalization;
using Microsoft.UI.Xaml;
using DayOfWeek = Windows.Globalization.DayOfWeek;

namespace Cofob.Gallery.Pages;

public sealed partial class CalendarPage : GalleryPage
{
    static readonly Dictionary<DateOnly, string> times = new()
    {
        [new(2026, 7, 2)] = "3 h 20 min",
        [new(2026, 7, 9)] = "5 h 05 min",
        [new(2026, 7, 14)] = "1 h 45 min",
        [new(2026, 7, 21)] = "4 h 10 min",
    };

    public CalendarPage()
    {
        InitializeComponent();
        Portuguese.Culture = new CultureInfo("pt-BR");
    }

    public DayOfWeek? Monday => DayOfWeek.Monday;

    public DateOnly? July { get; } = new DateOnly(2026, 7, 1);

    public DateOnly? Selection { get; } = new DateOnly(2026, 7, 14);

    public DateOnly? Middle { get; } = new DateOnly(2026, 7, 15);

    public DateOnly? Earliest { get; } = new DateOnly(2026, 7, 6);

    public DateOnly? Last { get; } = new DateOnly(2026, 8, 14);

    public Func<DateOnly, object?> Times { get; } = date => times.GetValueOrDefault(date);

    public Func<DateOnly, bool> IsWorkday { get; } = date => date.DayOfWeek is not (System.DayOfWeek.Saturday or System.DayOfWeek.Sunday);

    void Show(object? sender, EventArgs args) =>
        Selected.Text = $"Day {Controlled.Value:yyyy-MM-dd}, month {Controlled.Month:yyyy-MM}";

    void Reset(object sender, RoutedEventArgs args)
    {
        Controlled.Value = Selection;
        Controlled.Month = July;
        Show(null, EventArgs.Empty);
    }
}
