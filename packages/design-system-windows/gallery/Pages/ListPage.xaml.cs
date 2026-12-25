using System.Collections.ObjectModel;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed record Member(string Name, string Role)
{
    public string RemoveLabel => $"Remove {Name}";
}

public sealed partial class ListPage : GalleryPage
{
    public ListPage() => InitializeComponent();

    ObservableCollection<Member> Members { get; } = [new("Ada Lovelace", "Owner"), new("Alan Turing", "Editor")];

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new ListViewItem
        {
            Style = (Style)Application.Current.Resources["CfListRowStyle"],
            Content = "infra",
            Width = 120,
        };
    }

    void Remove(object sender, RoutedEventArgs args) => Members.Remove((Member)((Button)sender).Tag);
}
