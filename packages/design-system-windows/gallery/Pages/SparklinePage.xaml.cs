namespace Cofob.Gallery.Pages;

/// <summary>A row of the example with a table.</summary>
public sealed partial record PageViews(string Name, IReadOnlyList<double> Values)
{
    public string Last => $"{Values[^1]}";

    public string Label => $"From {Values[0]} to {Values[^1]}";
}

public sealed partial class SparklinePage : GalleryPage
{
    public SparklinePage() => InitializeComponent();

    public IReadOnlyList<double> Requests { get; } = new double[] { 12, 18, 15, 22, 19, 28, 34, 31, 42, 48 };

    public IReadOnlyList<double> Errors { get; } = new double[] { 2, 3, 2, 5, 4, 9, 14, 11 };

    public IReadOnlyList<double> Load { get; } = new double[] { 41, 43, 42, 44, 43, 42, 45, 43 };

    public IReadOnlyList<double> Temperature { get; } = new[] { 18, 19, 21, double.NaN, double.NaN, 24, double.NaN, 23, 22, 20 };

    public IReadOnlyList<PageViews> Views { get; } = new PageViews[]
    {
        new("Home", new double[] { 20, 24, 22, 30, 36, 41 }),
        new("Blog", new double[] { 33, 30, 31, 25, 22, 19 }),
    };
}
