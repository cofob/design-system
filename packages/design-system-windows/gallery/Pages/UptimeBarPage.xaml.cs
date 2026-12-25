using System.Globalization;
using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class UptimeBarPage : GalleryPage
{
    public UptimeBarPage() => InitializeComponent();

    public IReadOnlyList<CfUptimePeriod> Week { get; } = new CfUptimePeriod[]
    {
        new("Monday", "Operational", CfTone.Success),
        new("Tuesday", "Operational", CfTone.Success),
        new("Wednesday", "Degraded", CfTone.Warning),
        new("Thursday", "Operational", CfTone.Success),
        new("Friday", "Down", CfTone.Danger),
        new("Saturday", "Operational", CfTone.Success),
        new("Sunday", "Operational", CfTone.Success),
    };

    public IReadOnlyList<CfUptimePeriod> Days { get; } = Enumerable.Range(0, 90).Select(day =>
    {
        var label = new DateOnly(2026, 9, 1).AddDays(day).ToString("MMM d, yyyy", CultureInfo.InvariantCulture);
        return day switch
        {
            0 => new CfUptimePeriod(label, "No data"),
            41 => new(label, "Degraded", CfTone.Warning, "slow responses for 25 minutes"),
            72 => new(label, "Down", CfTone.Danger, "14 minutes"),
            _ => new(label, "Operational", CfTone.Success),
        };
    }).ToArray();

    public IReadOnlyList<CfUptimePeriod> Hours { get; } = new CfUptimePeriod[]
    {
        new("09:00", "Operational", CfTone.Success),
        new("10:00", "Operational", CfTone.Success),
        new("11:00", "Maintenance", CfTone.Info),
        new("12:00", "Operational", CfTone.Success),
    };
}
