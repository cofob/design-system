using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Gallery.Pages;

public sealed partial class SliderPage : GalleryPage
{
    public SliderPage() => InitializeComponent();

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new Slider { Value = 40, Width = 120 };
    }

    protected override void Ready() => Brightness.OnCommit(value => Saved.Text = $"Saved: {value}");

    void SetFontSize(object sender, RangeBaseValueChangedEventArgs e) => Sample?.FontSize = e.NewValue;
}
