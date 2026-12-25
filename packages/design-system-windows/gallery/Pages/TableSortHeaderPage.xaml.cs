namespace Cofob.Gallery.Pages;

public sealed record Release(string Version, DateOnly Date, string Label);

public sealed partial class TableSortHeaderPage : GalleryPage
{
    public TableSortHeaderPage() => InitializeComponent();

    FileSize[] Sizes { get; } = [new("notes.md", 12), new("photo.jpg", 840), new("report.pdf", 310)];

    Release[] Versions { get; } =
    [
        new("1.10", new(2026, 11, 2), "2 November 2026"),
        new("1.9", new(2026, 6, 20), "20 June 2026"),
        new("1.2", new(2025, 12, 9), "9 December 2025"),
    ];

    Func<object, IComparable?> NameOf { get; } = file => ((FileSize)file).Name;

    Func<object, IComparable?> SizeOf { get; } = file => ((FileSize)file).Size;

    Func<object, IComparable?> DateOf { get; } = release => ((Release)release).Date;

    protected override void Ready()
    {
        Files.Sort = new("Name");
        Releases.Sort = new("Date", IsDescending: true);
    }
}
