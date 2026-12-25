using System.Text.Json;
using System.Text.Json.Serialization;

namespace Cofob.Admin;

public enum Theme { Light, Dark, System }

public enum Density { Comfortable, Compact, Dense }

/// <summary>The columns of the services that a person can hide.</summary>
public enum ServiceColumn { Type, Region, Requests, Traffic, Latency, Deployed }

public sealed record Settings
{
    /// <summary>The languages for numbers and dates.</summary>
    public static IReadOnlyList<(string Id, string Name)> Locales { get; } =
    [
        ("en-US", "English (United States)"),
        ("en-GB", "English (United Kingdom)"),
        ("de-DE", "German"),
        ("fr-FR", "French"),
        ("pl-PL", "Polish"),
        ("sv-SE", "Swedish"),
        ("ja-JP", "Japanese"),
    ];

    public Theme Theme { get; init; } = Theme.System;
    public Density Density { get; init; } = Density.Comfortable;
    public string Locale { get; init; } = "en-GB";
    /// <summary>The IANA name, such as Europe/Berlin.</summary>
    public string TimeZone { get; init; } = LocalTimeZone;
    public IReadOnlyList<ServiceColumn> ServiceColumns { get; init; } =
        [ServiceColumn.Type, ServiceColumn.Region, ServiceColumn.Requests, ServiceColumn.Traffic, ServiceColumn.Deployed];
    public IReadOnlyList<NotificationKind> Notifications { get; init; } = Enum.GetValues<NotificationKind>();
    /// <summary>Milliseconds that each request takes.</summary>
    public int Delay { get; init; } = 400;
    /// <summary>All requests fail.</summary>
    public bool IsFailing { get; init; }

    static string LocalTimeZone => TimeZoneInfo.TryConvertWindowsIdToIanaId(TimeZoneInfo.Local.Id, out var id) ? id
        : TimeZoneInfo.Local.HasIanaId ? TimeZoneInfo.Local.Id : "UTC";

    /// <summary>Settings from a file can have values of another version of the app.</summary>
    internal bool IsValid => Locales.Any(locale => locale.Id == Locale) && TimeZoneInfo.TryFindSystemTimeZoneById(TimeZone, out _)
        && ServiceColumns is not null && Notifications is not null && Delay is >= 0 and <= 3000 && Enum.IsDefined(Theme) && Enum.IsDefined(Density);
}

/// <summary>Keeps the settings in a file. Without access to it, they stay until the app closes.</summary>
public sealed class Storage(string folder)
{
    static readonly JsonSerializerOptions options = new() { Converters = { new JsonStringEnumConverter() } };

    readonly string path = Path.Combine(folder, "settings.json");
    bool isLocked;

    /// <summary>Why the app does not use the saved settings, or null.</summary>
    public string? ReadError { get; private set; }

    /// <summary>Without a file that the app can read, it starts with the first settings. A file with an error stays under another name.</summary>
    public Settings Read()
    {
        (isLocked, ReadError) = (false, null);
        if (!File.Exists(path)) return new();
        try
        {
            if (Parse(File.ReadAllBytes(path)) is { } settings) return settings;
            // The next change writes a new file.
            var copy = Path.Combine(folder, $"settings-damaged-{DateTime.Now:yyyyMMdd-HHmmss-fff}.json");
            File.Move(path, copy);
            ReadError = $"The file has an error, or it is from another version of the app. It is now {copy}.";
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            isLocked = true;
            ReadError = $"Windows does not allow the app to use {path}. Until the next start, the app does not save the settings.";
        }
        return new();
    }

    static Settings? Parse(byte[] bytes)
    {
        try
        {
            return JsonSerializer.Deserialize<Settings>(bytes, options) is { IsValid: true } settings ? settings : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    public void Write(Settings settings)
    {
        // The file has settings that the app did not read.
        if (isLocked) return;
        try
        {
            Directory.CreateDirectory(folder);
            // A crash while it writes keeps the old file.
            File.WriteAllBytes(path + ".new", JsonSerializer.SerializeToUtf8Bytes(settings, options));
            File.Move(path + ".new", path, true);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
        }
    }
}
