using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class PollPage : GalleryPage
{
    public PollPage() => InitializeComponent();

    public IReadOnlyList<CfPollOption> Days { get; } = new CfPollOption[] { new("saturday", "Saturday", 4), new("sunday", "Sunday", 2) };

    public IReadOnlyList<CfPollOption> Food { get; } = new CfPollOption[] { new("bread", "Bread", 1), new("fruit", "Fruit", 3), new("tea", "Tea") };

    public IReadOnlyList<string> Own { get; } = new[] { "bread", "fruit" };

    public IReadOnlyList<CfPollOption> Colors { get; } = new CfPollOption[] { new("green", "Green", 9), new("blue", "Blue", 3) };

    public IReadOnlyList<CfPollOption> Drinks { get; } = new CfPollOption[] { new("tee", "Tee", 2), new("kaffee", "Kaffee", 5) };

    public Func<int, string> GermanVotes { get; } = count => $"Stimmen: {count}";

    void Save(object? sender, IReadOnlyList<string> value) => Vote.Text = $"Vote: {(value.Count > 0 ? string.Join(", ", value) : "none")}";
}
