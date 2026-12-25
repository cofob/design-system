using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class NumberFieldPage : GalleryPage
{
    public NumberFieldPage() => InitializeComponent();

    Entry[] Cart { get; } = [new("Notebook", "Notebook quantity")];

    readonly Stack<double> history = new(new double[] { 8 });

    public override IEnumerable<Func<Control>> States()
    {
        yield return () => new NumberBox { Value = 8, Width = 120 };
    }

    protected override void Ready()
    {
        Radius.OnCommit(value =>
        {
            history.Push(value);
            ShowHistory();
        });
    }

    void SetSizes(NumberBox sender, NumberBoxValueChangedEventArgs e)
    {
        if (!double.IsNaN(e.NewValue)) Layers.Text = $"Layers: {e.NewValue}, {e.NewValue}, {e.NewValue}";
    }

    void ShowTotal(NumberBox sender, NumberBoxValueChangedEventArgs e) => Total?.Text = $"Total: €{(double.IsNaN(e.NewValue) ? 0 : e.NewValue) * 80}";

    void Round(NumberBox sender, NumberBoxValueChangedEventArgs e) => Shape?.CornerRadius = new(double.IsNaN(e.NewValue) ? 0 : e.NewValue);

    void Undo(object sender, RoutedEventArgs e)
    {
        history.Pop();
        Radius.Value = history.Peek();
        ShowHistory();
    }

    void ShowHistory()
    {
        UndoButton.Content = $"Undo ({history.Count - 1})";
        UndoButton.IsEnabled = history.Count > 1;
    }
}
