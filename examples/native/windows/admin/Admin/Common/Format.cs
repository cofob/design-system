using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>Numbers and dates in the language and the time zone of the settings.</summary>
public static class Format
{
    public static CultureInfo Culture { get; private set; } = CultureInfo.GetCultureInfo("en-GB");

    public static TimeZoneInfo Zone { get; private set; } = TimeZoneInfo.Local;

    /// <summary>The distance from the time of the computer to the time of the app. Only the tests have one.</summary>
    internal static TimeSpan Offset { get; set; }

    internal static void Use(Settings settings) =>
        (Culture, Zone) = (CultureInfo.GetCultureInfo(settings.Locale), TimeZoneInfo.FindSystemTimeZoneById(settings.TimeZone));

    public static string Number(double value) => CfFormat.Number(value, "#,##0", Culture);

    public static string Compact(double value) => CfFormat.Compact(value, Culture);

    public static string Percent(double value) => Percent(value, 2);

    public static string Percent(double value, int digits) => CfFormat.Number(value, $"P{digits}", Culture);

    public static string Bytes(double value) => CfFormat.Bytes(value, false, Culture);

    /// <summary>A size of memory in megabytes, such as 512 MiB.</summary>
    public static string Memory(double megabytes) => CfFormat.Bytes(megabytes * 1024 * 1024, true, Culture);

    public static string Milliseconds(double value) => $"{Number(value)} ms";

    public static string Duration(TimeSpan value) => CfFormat.Duration(value, Culture);

    static DateTimeOffset InZone(DateTimeOffset value) => TimeZoneInfo.ConvertTime(value, Zone);

    /// <summary>The day and the month: 14 May.</summary>
    public static string Day(DateTimeOffset value) => InZone(value).ToString("M", Culture);

    /// <summary>The day, the short month, and the time: 14 May, 09:41.</summary>
    public static string DayAndTime(DateTimeOffset value) =>
        $"{InZone(value).ToString(Culture.DateTimeFormat.MonthDayPattern.Replace("MMMM", "MMM"), Culture)}, {InZone(value).ToString("t", Culture)}";

    /// <summary>The date and the time: 14 May 2026, 09:41.</summary>
    public static string DateAndTime(DateTimeOffset value) =>
        $"{InZone(value).ToString(Culture.DateTimeFormat.LongDatePattern.Replace("dddd", "").Trim(' ', ',', '.'), Culture)}, {InZone(value).ToString("t", Culture)}";

    /// <summary>The time for Cf.RelativeTime, which counts from the time of the computer.</summary>
    public static DateTimeOffset? Ago(DateTimeOffset value) => InZone(value - Offset);

    /// <summary>The distance to now, such as 5 minutes ago. It stays current.</summary>
    internal static TextBlock AgoText(DateTimeOffset value) => new() { Language = Culture.Name, RelativeTime = Ago(value) };
}
