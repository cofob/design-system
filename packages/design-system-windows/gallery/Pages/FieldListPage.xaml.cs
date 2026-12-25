using Cofob.DesignSystem;
using System.Collections.ObjectModel;

namespace Cofob.Gallery.Pages;

public sealed partial class FieldListPage : GalleryPage
{
    public FieldListPage() => InitializeComponent();

    readonly ObservableCollection<FieldListItem> variables =
    [
        new() { Name = "PORT", Value = "8080" },
        new() { Name = "API_TOKEN", Value = "example", IsSecret = true },
    ];
    readonly ObservableCollection<FieldListItem> guests = [new() { Name = "Mira", Value = "mira@example.com" }];

    protected override void Ready()
    {
        Fill(Links, [new() { Name = "Blog", Value = "https://example.com" }, new() { Name = "Code", Value = "https://example.org" }]);
        Links.ItemLabel = number => $"Link {number}";
        Fill(Variables, variables);
        Variables.ItemLabel = number => $"Variable {number}";
        variables.CollectionChanged += (_, _) => ShowNames();
        foreach (var variable in variables) variable.PropertyChanged += (_, _) => ShowNames();
        ShowNames();
        Fill(Guests, guests);
        Fill(Redirects, [new() { Name = "/old", Value = "/new" }, new() { Name = "news", Value = "/blog", Error = "Start with a slash." }]);
        Fill(Phones, [new() { Name = "+49 30 123456" }]);
        Phones.ItemLabel = number => $"Nummer {number}";
        Phones.RemoveLabel = label => $"{label} entfernen";
        Phones.RemovedLabel = label => $"{label} entfernt";
    }

    static void Fill(CfFieldList list, ObservableCollection<FieldListItem> items) =>
        (list.ItemsSource, list.CreateItem) = (items, () => new FieldListItem());

    void ShowNames() => Names.Text = $"Names: {string.Join(", ", variables.Select(variable => variable.Name))}";

    void Send(object? sender, EventArgs e) =>
        Sent.Text = $"Sent: {string.Join(", ", guests.Select(guest => $"{guest.Name} {guest.Value}"))}";
}
