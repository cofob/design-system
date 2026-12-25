using System.Collections.Concurrent;
using System.Globalization;
using System.Runtime.InteropServices;

namespace Cofob.DesignSystem;

/// <summary>
/// Texts for numbers, sizes, and times in the language of the application, which is CultureInfo.CurrentUICulture. Use
/// them with x:Bind: <c>{x:Bind cf:CfFormat.Bytes(Size)}</c>.
/// </summary>
public static partial class CfFormat
{
    static readonly ConcurrentDictionary<(string Culture, string Format), nint> formatters = [];

    /// <summary>A number with the separators of the language and at most 3 decimals: 1,284,300.</summary>
    public static string Number(double value) => Number(value, "#,##0.###");

    /// <summary>A number with a format of .NET. <c>P2</c> is a percentage.</summary>
    public static string Number(double value, string format) => Number(value, format, CultureInfo.CurrentUICulture);

    /// <inheritdoc cref="Number(double, string)"/>
    public static string Number(double value, string format, CultureInfo culture) =>
        double.IsFinite(value) ? value.ToString(format, culture) : "";

    /// <summary>A short number: 1.3M.</summary>
    public static string Compact(double value) => Compact(value, CultureInfo.CurrentUICulture);

    /// <inheritdoc cref="Compact(double)"/>
    public static string Compact(double value, CultureInfo culture) => Icu(value, "compact-short", culture);

    /// <summary>An amount of money: €12.50. The currency is a code such as EUR.</summary>
    public static string Currency(double value, string currency) => Currency(value, currency, CultureInfo.CurrentUICulture);

    /// <inheritdoc cref="Currency(double, string)"/>
    public static string Currency(double value, string currency, CultureInfo culture) => Icu(value, $"currency/{currency}", culture);

    /// <summary>A size with at most one decimal: 1.5 MB.</summary>
    public static string Bytes(double value) => Bytes(value, false);

    /// <summary>A size with at most one decimal. A binary size counts by 1024: 1.5 MiB.</summary>
    public static string Bytes(double value, bool isBinary) => Bytes(value, isBinary, CultureInfo.CurrentUICulture);

    /// <inheritdoc cref="Bytes(double, bool)"/>
    public static string Bytes(double value, bool isBinary, CultureInfo culture)
    {
        if (!double.IsFinite(value)) return "";
        string[] units = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"];
        var size = isBinary ? 1024 : 1000;
        var unit = 0;
        // The rounded amount decides, so that 999,999 bytes are 1 MB and not 1,000 kB.
        while (unit < units.Length - 1 && Math.Round(Math.Abs(value), 1, MidpointRounding.AwayFromZero) >= size)
        {
            value /= size;
            unit++;
        }
        if (unit == 0) return Icu(value, "unit/byte unit-width-full-name precision-integer", culture);
        return isBinary
            ? $"{Number(value, "#,##0.#", culture)}\u00a0{" KMGTP"[unit]}iB"
            : Icu(value, $"unit/{units[unit]} unit-width-short .#", culture);
    }

    static readonly (string Unit, TimeSpan Size)[] durationUnits =
        [("day", TimeSpan.FromDays(1)), ("hour", TimeSpan.FromHours(1)), ("minute", TimeSpan.FromMinutes(1)), ("second", TimeSpan.FromSeconds(1))];

    /// <summary>A duration with its two largest units: 2h 5m, 1.5s, or 240ms.</summary>
    public static string Duration(TimeSpan value) => Duration(value, CultureInfo.CurrentUICulture);

    /// <inheritdoc cref="Duration(TimeSpan)"/>
    public static string Duration(TimeSpan value, CultureInfo culture)
    {
        var sign = value < default(TimeSpan) ? -1 : 1;
        var total = value.Duration();
        var milliseconds = Round(total.TotalMilliseconds);
        if (milliseconds == 0) return Unit(0, "second");
        if (milliseconds < 1000) return Unit(sign * milliseconds, "millisecond");
        if (Round(milliseconds / 100) < 600) return Unit(sign * Round(milliseconds / 100) / 10, "second");
        // The smaller unit is rounded first: 59 minutes and 59.9 seconds are 1 hour, not 59 minutes and 60 seconds.
        var index = Array.FindIndex(durationUnits, unit => total >= unit.Size);
        index = index < 0 ? durationUnits.Length - 2 : Math.Min(index, durationUnits.Length - 2);
        TimeSpan rounded;
        while (true)
        {
            var smaller = durationUnits[index + 1].Size;
            rounded = Round(total / smaller) * smaller;
            if (index == 0 || rounded < durationUnits[index - 1].Size) break;
            index--;
        }
        var (unit, size) = durationUnits[index];
        var (restUnit, restSize) = durationUnits[index + 1];
        var count = Math.Floor(rounded / size);
        var rest = Round((rounded - count * size) / restSize);
        return rest == 0 ? Unit(sign * count, unit) : $"{Unit(sign * count, unit)} {Unit(rest, restUnit)}";

        static double Round(double number) => Math.Round(number, MidpointRounding.AwayFromZero);

        string Unit(double amount, string name) => Icu(amount, $"unit/{name} unit-width-narrow .#", culture);
    }

    static readonly (int Unit, TimeSpan Size)[] relativeUnits =
    [
        // The numbers are values of URelativeDateTimeUnit of ICU.
        (0, TimeSpan.FromDays(365.25)),
        (2, TimeSpan.FromDays(30.4375)),
        (3, TimeSpan.FromDays(7)),
        (4, TimeSpan.FromDays(1)),
        (5, TimeSpan.FromHours(1)),
        (6, TimeSpan.FromMinutes(1)),
    ];

    /// <summary>The distance to now with one unit: 5 minutes ago. Less than a minute is now.</summary>
    public static string RelativeTime(DateTimeOffset value) => RelativeTime(value, DateTimeOffset.Now);

    /// <inheritdoc cref="RelativeTime(DateTimeOffset)"/>
    public static string RelativeTime(DateTimeOffset value, DateTimeOffset now) => RelativeTime(value, now, CultureInfo.CurrentUICulture);

    /// <inheritdoc cref="RelativeTime(DateTimeOffset)"/>
    public static string RelativeTime(DateTimeOffset value, DateTimeOffset now, CultureInfo culture)
    {
        var distance = value - now;
        var (unit, size) = relativeUnits.FirstOrDefault(unit => distance.Duration() >= unit.Size);
        var formatter = formatters.GetOrAdd((culture.Name, "relative"), key =>
        {
            var error = 0;
            var opened = ureldatefmt_open(Locale(key.Culture), 0, 0, 256, ref error);
            return Check(opened, error);
        });
        // With 0 seconds the text is now.
        var amount = size == default ? 0 : Math.Truncate(distance / size);
        return Read((Span<char> text, ref int error) => size == default
            ? ureldatefmt_format(formatter, amount, 7, ref MemoryMarshal.GetReference(text), text.Length, ref error)
            : ureldatefmt_formatNumeric(formatter, amount, unit, ref MemoryMarshal.GetReference(text), text.Length, ref error));
    }

    /// <summary>The time until the text of RelativeTime changes.</summary>
    internal static TimeSpan RelativeTimeDelay(DateTimeOffset value, DateTimeOffset now)
    {
        var elapsed = now - value;
        var index = Array.FindIndex(relativeUnits, unit => elapsed.Duration() >= unit.Size);
        var size = index < 0 ? TimeSpan.FromMinutes(1) : relativeUnits[index].Size;
        if (elapsed < default(TimeSpan)) return index < 0 ? size - elapsed : TimeSpan.FromTicks(-elapsed.Ticks % size.Ticks) + TimeSpan.FromMilliseconds(1);
        var next = (Math.Floor(elapsed / size) + 1) * size;
        if (index > 0 && relativeUnits[index - 1].Size < next) next = relativeUnits[index - 1].Size;
        return next - elapsed;
    }

    /// <summary>A date with its time and the distance to UTC: Dec 23, 2026, 3:04 PM (UTC+01:00).</summary>
    public static string DateAndTime(DateTimeOffset value) => DateAndTime(value, CultureInfo.CurrentUICulture);

    /// <inheritdoc cref="DateAndTime(DateTimeOffset)"/>
    public static string DateAndTime(DateTimeOffset value, CultureInfo culture)
    {
        var zone = value.Offset == default ? "UTC" : $"UTC{value.ToString("zzz", culture)}";
        return $"{value.ToString("D", culture)}, {value.ToString("t", culture)} ({zone})";
    }

    /// <summary>Hours, minutes, and seconds with the digits of the language. The zone is a name such as Europe/Berlin.</summary>
    internal static string Time(DateTimeOffset value, string zone, CultureInfo culture)
    {
        var time = TimeZoneInfo.ConvertTime(value, TimeZoneInfo.FindSystemTimeZoneById(zone));
        return string.Join(":", ((int[])[time.Hour, time.Minute, time.Second]).Select(part => Icu(part, "integer-width/00", culture)));
    }

    static string Icu(double value, string skeleton, CultureInfo culture)
    {
        if (!double.IsFinite(value)) return "";
        var error = 0;
        var formatter = formatters.GetOrAdd((culture.Name, skeleton), key =>
        {
            var code = 0;
            var opened = unumf_openForSkeletonAndLocale(key.Format, key.Format.Length, Locale(key.Culture), ref code);
            return Check(opened, code);
        });
        var result = Check(unumf_openResult(ref error), error);
        try
        {
            unumf_formatDouble(formatter, value, result, ref error);
            Check(result, error);
            return Read((Span<char> text, ref int code) => unumf_resultToString(result, ref MemoryMarshal.GetReference(text), text.Length, ref code));
        }
        finally
        {
            unumf_closeResult(result);
        }
    }

    delegate int Writer(Span<char> text, ref int error);

    static string Read(Writer write)
    {
        Span<char> text = stackalloc char[128];
        var error = 0;
        var length = write(text, ref error);
        Check(0, error);
        return new(text[..length]);
    }

    static string Locale(string culture) => culture.Length == 0 ? "en" : culture.Replace('-', '_');

    /// <summary>Codes over 0 are errors, and the others are warnings.</summary>
    static nint Check(nint value, int error) => error <= 0 ? value : throw new InvalidOperationException($"ICU error {error}");

    // Windows has ICU. .NET has no compact numbers, units, and relative times.
    [LibraryImport("icu.dll", StringMarshalling = StringMarshalling.Utf16)]
    private static partial nint unumf_openForSkeletonAndLocale(string skeleton, int length, [MarshalAs(UnmanagedType.LPUTF8Str)] string locale, ref int error);
    [LibraryImport("icu.dll")]
    private static partial nint unumf_openResult(ref int error);
    [LibraryImport("icu.dll")]
    private static partial void unumf_formatDouble(nint formatter, double value, nint result, ref int error);
    [LibraryImport("icu.dll", StringMarshalling = StringMarshalling.Utf16)]
    private static partial int unumf_resultToString(nint result, ref char text, int length, ref int error);
    [LibraryImport("icu.dll")]
    private static partial void unumf_closeResult(nint result);
    [LibraryImport("icu.dll")]
    private static partial nint ureldatefmt_open([MarshalAs(UnmanagedType.LPUTF8Str)] string locale, nint numberFormat, int style, int context, ref int error);
    [LibraryImport("icu.dll", StringMarshalling = StringMarshalling.Utf16)]
    private static partial int ureldatefmt_format(nint formatter, double offset, int unit, ref char text, int length, ref int error);
    [LibraryImport("icu.dll", StringMarshalling = StringMarshalling.Utf16)]
    private static partial int ureldatefmt_formatNumeric(nint formatter, double offset, int unit, ref char text, int length, ref int error);
}
