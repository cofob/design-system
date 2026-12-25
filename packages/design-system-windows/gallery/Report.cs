namespace Cofob.Gallery;

/// <summary>
/// The pages that a run started, and its error in a second file. The tests read which page has the error, and continue after it
/// in a new gallery.
/// </summary>
static class Report
{
    public static string? Path { get; set; }

    public static void Page(string name)
    {
        if (Path is not null) File.AppendAllText(Path, name + Environment.NewLine);
    }

    public static void Error(Exception exception)
    {
        if (Path is not null) File.AppendAllText(Path + ".error", exception + Environment.NewLine);
    }
}
