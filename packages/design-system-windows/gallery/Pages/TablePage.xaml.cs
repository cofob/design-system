using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed record Entry(string Name, string Value);

public sealed record Browser(string Feature, string Chrome, string Edge, string Firefox, string Safari);

public sealed record Branch(string Name, string Status, CfTone Tone)
{
    public string DeleteLabel => $"Delete {Name}";
}

public sealed record Service(string Name, string Details)
{
    public string RestartLabel => $"Restart {Name}";
}

public sealed record FileSize(string Name, int Size)
{
    public string Text => $"{Size} KB";
}

public sealed record QueuedTask(string Name, int Value);

public sealed partial class TablePage : GalleryPage
{
    readonly QueuedTask[] queue = [new("Import", 4), new("Backup", 12), new("Report", 1)];

    public TablePage() => InitializeComponent();

    Entry[] Packages { get; } = [new("CSS", "18 KB"), new("React", "24 KB"), new("Svelte", "21 KB")];

    Entry[] Limits { get; } = [new("Upload size", "5 MB"), new("Requests per minute", "60")];

    Entry[] Regions { get; } = [new("Europe", "24 ms"), new("Asia", "81 ms")];

    Entry[] Invoice { get; } = [new("Storage", "€12"), new("Traffic", "€4")];

    Entry[] Costs { get; } = [new("Storage", "€1,112.40"), new("Traffic", "€94.05")];

    Browser[] Support { get; } = [new("Popover", "114", "114", "125", "17")];

    Entry[] Ports { get; } =
    [
        new("SSH", "22"), new("DNS", "53"), new("HTTP", "80"), new("HTTPS", "443"), new("PostgreSQL", "5432"), new("Redis", "6379"),
        new("Prometheus", "9090"),
    ];

    Branch[] Branches { get; } = [new("main", "Live", CfTone.Success), new("search", "Failed", CfTone.Danger)];

    Service[] Services { get; } = [new("search", "Finds pages by their text"), new("mail", "Sends the invoices")];

    Entry[] ServiceStates { get; } = [new("search", "Running"), new("mail", "Degraded"), new("images", "Running")];

    FileSize[] Sizes { get; } = [new("notes.md", 12), new("photo.jpg", 840), new("report.pdf", 310)];

    Func<object, IComparable?> NameOf { get; } = file => ((FileSize)file).Name;

    Func<object, IComparable?> SizeOf { get; } = file => ((FileSize)file).Size;

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new Button { Style = Style("CfTableSortStyle"), Content = "Size" };
        yield return () => new ListViewItem { Style = Style("CfTableRowStyle"), Content = "notes.md", Width = 120 };
        yield return () => new ListViewItem { Style = Style("CfTableRowStyle"), Content = "notes.md", Width = 120, IsSelected = true };

        static Style Style(string key) => (Style)Application.Current.Resources[key];
    }

    protected override void Ready()
    {
        Current.CurrentItem = ServiceStates[1];
        Files.Sort = new("Name");
        ShowQueue();
    }

    void SortQueue(object? sender, CfTableSort sort) => ShowQueue();

    void ShowQueueOrder(object sender, RoutedEventArgs args)
    {
        Queue.Sort = null;
        ShowQueue();
    }

    void ShowQueue() => Queue.ItemsSource = Queue.Sort switch
    {
        null => queue,
        { IsDescending: true } => queue.OrderByDescending(task => task.Value).ToArray(),
        _ => queue.OrderBy(task => task.Value).ToArray(),
    };
}
