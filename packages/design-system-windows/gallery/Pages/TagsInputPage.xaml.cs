using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class TagsInputPage : GalleryPage
{
    public TagsInputPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CfTagsInput { Values = ["Code"], Width = 120 };
    }

    protected override void Ready()
    {
        Topics.Values = ["Design", "Code"];
        Skills.Values = ["TypeScript"];
        People.Validate = value => value.Contains('@') ? null : $"{value} is not an email address.";
        Hashtags.Values = ["travel", "food"];
        Ingredients.Values = ["Flour", "Water"];
        Languages.Values = ["English", "Estonian"];
        Genres.Values = ["Krimi"];
        Genres.RemoveLabel = label => $"{label} entfernen";
        Genres.AddedLabel = label => $"{label} hinzugefügt";
        Genres.RemovedLabel = label => $"{label} entfernt";
        Genres.DuplicateLabel = label => $"{label} ist schon vorhanden";
        Genres.MaxLabel = max => $"Höchstens {max}.";
    }

    void Reset(object sender, RoutedEventArgs e) => Skills.Values = ["TypeScript"];

    void Count(object? sender, EventArgs e) => Total.Text = $"Ingredients: {Ingredients.Values.Count}";
}
