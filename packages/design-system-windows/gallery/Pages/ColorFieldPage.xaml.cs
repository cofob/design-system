using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class ColorFieldPage : GalleryPage
{
    public ColorFieldPage() => InitializeComponent();

    Entry[] Series { get; } = [new("Visitors", "#0284c7")];

    string saved = "#7c3aed";

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new CfColorField { Value = "#0ea5e9", Width = 120 };
    }

    protected override void Ready() => Show(null, EventArgs.Empty);

    public override Action[] Popups() => [() => Accent.IsPickerOpen = true];

    void Show(object? sender, EventArgs e) => Result?.Text = $"Current: {LabelColor.Value}. Saved: {saved}";

    void Save(object? sender, EventArgs e)
    {
        saved = LabelColor.Value;
        Show(sender, e);
    }
}
