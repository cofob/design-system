using System.Collections.ObjectModel;
using System.ComponentModel;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;

namespace Cofob.Gallery.Pages;

/// <summary>An item of a tree.</summary>
public sealed partial class TreeEntry(string label, params TreeEntry[] children) : INotifyPropertyChanged
{
    const string folder = "\uE8B7", file = "\uE8A5";

    public event PropertyChangedEventHandler? PropertyChanged;

    public string Label { get; set => Set(ref field, value, nameof(Label)); } = label;

    public ObservableCollection<TreeEntry> Children { get; } = [.. children];

    public bool IsExpanded { get; set => Set(ref field, value, nameof(IsExpanded)); }

    public bool IsRenaming { get; set => Set(ref field, value, nameof(IsRenaming)); }

    public bool IsMuted { get; set => Set(ref field, value, nameof(IsMuted)); }

    public bool IsEnabled { get; init; } = true;

    public bool HasIcon { get; init; }

    public bool CanHaveChildren => !HasIcon || Children.Count > 0;

    public bool IsShown => !IsMuted;

    public string ToggleLabel => $"{(IsMuted ? "Show" : "Hide")} {Label}";

    public string EyeGlyph => IsMuted ? "\uED1A" : "\uE7B3";

    public IconElement? Icon() => HasIcon ? new FontIcon { Glyph = Children.Count > 0 ? folder : file } : null;

    public void Rename(object? sender, string label) => Label = label;

    public void Toggle()
    {
        IsMuted = !IsMuted;
        foreach (var name in (string[])[nameof(IsShown), nameof(ToggleLabel), nameof(EyeGlyph)]) PropertyChanged?.Invoke(this, new(name));
    }

    public override string ToString() => Label;

    void Set<T>(ref T field, T value, string name)
    {
        if (EqualityComparer<T>.Default.Equals(field, value)) return;
        field = value;
        PropertyChanged?.Invoke(this, new(name));
    }
}

public sealed partial class TreePage : GalleryPage
{
    public TreePage() => InitializeComponent();

    TreeEntry[] FileEntries { get; } =
    [
        new("src", new("components", new TreeEntry("Button.tsx")), new("App.tsx")) { IsExpanded = true },
        new("public", new TreeEntry("logo.svg")),
        new("package.json"),
    ];

    TreeEntry[] FolderEntries { get; } =
        [new("Inbox", new("Invoices"), new("Travel"), new("Receipts")) { IsExpanded = true }, new("Drafts"), new("Sent")];

    TreeEntry[] BackupEntries { get; } =
    [
        new("Documents", File("contract.pdf"), new("old contract.pdf") { HasIcon = true, IsMuted = true }, new("taxes.pdf") { HasIcon = true, IsEnabled = false })
        {
            HasIcon = true, IsExpanded = true,
        },
        new("Photos", File("lake.jpg")) { HasIcon = true },
    ];

    TreeEntry[] PageEntries { get; } =
    [
        new("Introduction"), new("Guides", new("Installation"), new("Themes")) { IsExpanded = true },
        new("Reference", new TreeEntry("Tokens")),
    ];

    TreeEntry[] RegionEntries { get; } = [new("Europe", new("Frankfurt"), new("Paris")), new("Asia", new TreeEntry("Tokyo"))];

    TreeEntry[] ChapterEntries { get; } = [new("Part one", new("Arrival"), new("The harbor")) { IsExpanded = true }, new("Notes")];

    ObservableCollection<TreeEntry> ProjectEntries { get; } =
    [
        new("Design", File("sketch.png"), File("colors.json")) { HasIcon = true, IsExpanded = true },
        new("Texts", File("readme.md")) { HasIcon = true, IsExpanded = true },
    ];

    ObservableCollection<TreeEntry> TrackEntries { get; } =
        [new("Album", new("Intro"), new("Song")) { IsExpanded = true }, new("Bonus")];

    TreeEntry[] LayerEntries { get; } = [new("Car", new("Body"), new("Wheels") { IsMuted = true }) { IsExpanded = true }];

    TreeEntry[] SceneEntries { get; } = [new("Camera"), new("Lamp", new TreeEntry("Bulb"))];

    static TreeEntry File(string name) => new(name) { HasIcon = true };

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => Tree(false);
        yield return () => Tree(true);

        static TreeView Tree(bool isSelected)
        {
            var node = new TreeViewNode { Content = "App.tsx" };
            var tree = new TreeView { Width = 120, RootNodes = { node } };
            if (isSelected) tree.SelectedNode = node;
            return tree;
        }
    }

    protected override void Ready()
    {
        Files.SelectedItem = FileEntries[0].Children[1];
        Links.SelectedItem = PageEntries[1].Children[0];
        Chapters.SelectedItem = ChapterEntries[0].Children[0];
        Tracks.SelectedItem = TrackEntries[0].Children[1];
        // The list of the selected items exists after the first layout.
        DispatcherQueue.TryEnqueue(() =>
        {
            if (Folders.SelectedItems is null) return;
            foreach (var item in FolderEntries[0].Children.Take(2)) Folders.SelectedItems.Add(item);
            ShowFolders(Folders, null);
        });
    }

    void ShowFolders(TreeView sender, TreeViewSelectionChangedEventArgs? args) =>
        Selected.Text = $"Selected: {(Folders.SelectedItems.Count > 0 ? string.Join(", ", Folders.SelectedItems) : "none")}";

    void ToggleRegions(object sender, RoutedEventArgs args)
    {
        var isOpen = RegionEntries.All(item => item.IsExpanded);
        foreach (var item in RegionEntries) item.IsExpanded = !isOpen;
        OpenAll.Content = isOpen ? "Open all" : "Close all";
    }

    void StartRename(object sender, RoutedEventArgs args) => ((TreeEntry?)Chapters.SelectedItem)?.IsRenaming = true;

    void Move(object sender, RoutedEventArgs args) => Tracks.MoveSelected(Enum.Parse<CfTreeMove>((string)((FrameworkElement)sender).Tag));

    void Open(object sender, DoubleTappedRoutedEventArgs args)
    {
        if ((args.OriginalSource as FrameworkElement)?.DataContext is TreeEntry item) LastEvent.Text = $"Open {item}";
    }

    void ShowMenu(UIElement sender, ContextRequestedEventArgs args)
    {
        if ((args.OriginalSource as FrameworkElement)?.DataContext is not TreeEntry item) return;
        LastEvent.Text = $"Menu of {item}";
        args.Handled = true;
    }
}
