using System.Globalization;

namespace Cofob.Admin.UI;

/// <summary>
/// Arguments of the app. A person needs none of them.
/// --style System uses the look of Windows.
/// --page /services?status=Failed opens a page.
/// --data folder keeps the settings in another folder.
/// --theme Dark, --time 2026-05-14T12:00, and --size 1200x800 are for the tests.
/// --picture file saves a picture of the window, and closes it.
/// </summary>
sealed class Arguments(string[] values)
{
    public string Style => Read("--style") ?? "Cofob";

    public string? Page => Read("--page");

    public string Data => Read("--data")
        ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "cofob-admin");

    public Theme? Theme => Enum.TryParse<Theme>(Read("--theme"), out var theme) ? theme : null;

    public DateTimeOffset? Time => Read("--time") is { } time ? DateTimeOffset.Parse(time, CultureInfo.InvariantCulture) : null;

    public (int Width, int Height)? Size => Read("--size")?.Split('x') is [var width, var height]
        ? (int.Parse(width, CultureInfo.InvariantCulture), int.Parse(height, CultureInfo.InvariantCulture)) : null;

    public string? Picture => Read("--picture");

    string? Read(string name) => Array.IndexOf(values, name) is var index and >= 0 ? values.ElementAtOrDefault(index + 1) : null;
}
