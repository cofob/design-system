using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class BoardPage : GalleryPage
{
    public BoardPage()
    {
        InitializeComponent();
        Translated.MoveLabel = label => $"{label} verschieben";
        Translated.ToLabel = column => $"Nach {column}";
        Translated.MovedLabel = (label, column, place, count) => $"{label}: {column}, {place} von {count}";
    }

    public IReadOnlyList<CfBoardColumn> Trip { get; } = new CfBoardColumn[]
    {
        new("open", "Open", new CfBoardItem[] { new("tent", "Buy a tent"), new("map", "Print the map") }),
        new("active", "In progress", new CfBoardItem[] { new("train", "Book the train") }),
        new("done", "Done", Array.Empty<CfBoardItem>()),
    };

    public IReadOnlyList<CfBoardColumn> Issues { get; } = new CfBoardColumn[]
    {
        new("review", "Review", new CfBoardItem[]
        {
            new("42", "Dark theme", "Mira, Due on Monday"),
            new("57", "Faster search", "Noor, Due on Friday"),
        }),
        new("released", "Released", new CfBoardItem[] { new("38", "Offline mode", "Tariq, Since May") }),
    };

    public IReadOnlyList<CfBoardColumn> Meals { get; } = new CfBoardColumn[]
    {
        new("monday", "Monday", new CfBoardItem[] { new("soup", "Soup") }),
        new("tuesday", "Tuesday", new CfBoardItem[] { new("pasta", "Pasta") }),
    };

    public IReadOnlyList<CfBoardColumn> Shopping { get; } = new CfBoardColumn[]
    {
        new("offen", "Offen", new CfBoardItem[] { new("brot", "Brot kaufen") }),
        new("fertig", "Fertig", Array.Empty<CfBoardItem>()),
    };

    void Move(object? sender, CfBoardMove move)
    {
        var board = (CfBoard)sender!;
        board.Columns = CfBoard.MoveItem(board.Columns!, move);
    }

    void Open(object? sender, CfBoardItem item) => Opened.Text = $"Opened: {item.Label}";
}
