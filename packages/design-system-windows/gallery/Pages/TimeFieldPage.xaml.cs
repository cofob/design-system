using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class TimeFieldPage : GalleryPage
{
    public TimeFieldPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new TimePicker { SelectedTime = new(9, 30, 0), ClockIdentifier = "24HourClock", Width = 120 };
    }

    void CheckRange(TimePicker sender, TimePickerSelectedValueChangedEventArgs e) =>
        sender.Error = e.NewTime is { } time && (time < TimeSpan.FromHours(9) || time > TimeSpan.FromHours(17)) ? "Choose a time from 9:00 to 17:00." : "";

    void ShowReminder(TimePicker sender, TimePickerSelectedValueChangedEventArgs e) =>
        Reminder?.Text = e.NewTime is { } time ? $"Every day at {time:hh\\:mm}" : "No reminder";
}
