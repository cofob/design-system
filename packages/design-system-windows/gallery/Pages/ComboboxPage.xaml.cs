using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class ComboboxPage : GalleryPage
{
    public ComboboxPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CfCombobox { PlaceholderText = "Region", Width = 120 };
    }

    readonly string[] cities = ["Tallinn", "Tampere", "Tartu", "Turku"];

    protected override void Ready()
    {
        Channels.SelectedValues = ["email", "push"];
        City.LoadOptions = async (query, cancellation) =>
        {
            await Task.Delay(500, cancellation);
            return cities.Where(city => city.Contains(query, StringComparison.CurrentCultureIgnoreCase))
                .Select(city => new CfOption { Value = city, Label = city }).ToArray();
        };
        Person.LoadOptions = async (_, cancellation) =>
        {
            await Task.Delay(500, cancellation);
            throw new HttpRequestException("Offline");
        };
        Reviewers.SelectedValues = ["ada"];
        Colors.ResultsLabel = count => $"{count} Treffer";
        Colors.RemoveLabel = label => $"{label} entfernen";
        Colors.AddedLabel = label => $"{label} hinzugefügt";
        Colors.RemovedLabel = label => $"{label} entfernt";
        Colors.SelectedValues = ["rot"];
    }

    public override Action[] Popups() => [() => Office.IsOpen = License.IsOpen = Channels.IsOpen = true];

    void CountReviewers(object? sender, EventArgs e) => Total.Text = $"Selected: {Reviewers.SelectedValues.Count}";
}
