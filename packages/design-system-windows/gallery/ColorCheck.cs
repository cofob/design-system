using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;

namespace Cofob.Gallery;

/// <summary>
/// Opens each page in one color mode, changes the mode, and compares all brushes with those of a page that opened in the new
/// mode. The garbage collector runs before the change, because it removes the .NET objects of the elements that only the
/// window uses.
/// </summary>
static class ColorCheck
{
    /// <summary>Writes the differences into a file. The file is empty if there are none.</summary>
    public static async Task Save(MainWindow window, CfTheme theme, string file, string? page)
    {
        CfRing.AnimationsEnabled = false;
        var differences = new List<string>();
        foreach (var name in PageNames.All.Select(names => names.Name).Where(name => page is null || page.Split(',').Contains(name)))
        {
            Report.Page(name);
            foreach (var style in Enum.GetValues<CfStyle>())
            {
                window.ClosePage();
                if (style != theme.Style) window.SetStyle(style, null);
                foreach (var (first, second) in ((CfColorMode, CfColorMode)[])[(CfColorMode.Light, CfColorMode.Dark), (CfColorMode.Dark, CfColorMode.Light)])
                {
                    theme.ColorMode = second;
                    var expected = await Open(name);
                    theme.ColorMode = first;
                    await Open(name);
                    for (var pass = 0; pass < 2; pass++)
                    {
                        // The finalizers need this thread, so it must not wait for them.
                        GC.Collect();
                        await Task.Delay(50);
                    }
                    theme.ColorMode = second;
                    // A busy computer needs some time for a page that draws a lot, such as the charts.
                    var actual = await Settled(expected);
                    if (actual.Count != expected.Count) differences.Add($"{name} {style} {second}: {actual.Count} brushes and not {expected.Count}");
                    differences.AddRange(expected.Where(brush => actual.TryGetValue(brush.Key, out var other) && other != brush.Value)
                        .Select(brush => $"{name} {style} {second}: {brush.Key} is {actual[brush.Key]} and not {brush.Value}"));
                }
            }
            // The next page can stop the gallery.
            File.WriteAllLines(file, differences);
        }

        async Task<Dictionary<string, string>> Settled(Dictionary<string, string> expected)
        {
            for (var wait = 0; ; wait++)
            {
                await Task.Delay(300);
                var colors = Read(window.Page.Panel);
                if (wait == 10 || colors.Count == expected.Count && !colors.Except(expected).Any()) return colors;
            }
        }

        async Task<Dictionary<string, string>> Open(string name)
        {
            window.ClosePage();
            window.Open(name);
            await Shots.Loaded(window);
            await Task.Delay(300);
            // The items of a list come in later.
            if (Shots.HasList(window.Page.Panel)) await Task.Delay(1000);
            // On a busy computer, the last elements can still wait for their first frame.
            for (var frame = 0; frame < 3; frame++) await Shots.NextFrame();
            return Read(window.Page.Panel);
        }
    }

    /// <summary>The colors of all elements with their places in the tree.</summary>
    static Dictionary<string, string> Read(DependencyObject root)
    {
        var colors = new Dictionary<string, string>();
        Add(root, "");
        return colors;

        void Add(DependencyObject element, string path)
        {
            // A hidden element gets its color when it comes.
            if (element is UIElement { Visibility: Visibility.Collapsed } or CfRing { IsActive: false }) return;
            foreach (var (name, brush) in Brushes(element))
            {
                if (brush is SolidColorBrush solid) colors[$"{path} {name}"] = $"{solid.Color} {solid.Opacity:0.##}";
            }
            for (var index = 0; index < VisualTreeHelper.GetChildrenCount(element); index++)
            {
                var child = VisualTreeHelper.GetChild(element, index);
                Add(child, $"{path}/{(child as FrameworkElement)?.Name}{child.GetType().Name}{index}");
            }
        }
    }

    static List<(string Name, Brush? Brush)> Brushes(DependencyObject element) => element switch
    {
        TextBlock text =>
        [
            ("Foreground", text.Foreground),
            .. text.Inlines.SelectMany(Inlines).Select((inline, index) => ($"Inline{index}", (Brush?)inline.Foreground)),
            .. text.TextHighlighters.SelectMany(Highlighter),
        ],
        RichTextBlock text =>
        [
            ("Foreground", text.Foreground),
            .. text.Blocks.OfType<Paragraph>().SelectMany(paragraph => paragraph.Inlines).SelectMany(Inlines)
                .Select((inline, index) => ($"Inline{index}", (Brush?)inline.Foreground)),
            .. text.TextHighlighters.SelectMany(Highlighter),
        ],
        Border border => [("Background", border.Background), ("BorderBrush", border.BorderBrush)],
        Grid grid => [("Background", grid.Background), ("BorderBrush", grid.BorderBrush)],
        StackPanel panel => [("Background", panel.Background), ("BorderBrush", panel.BorderBrush)],
        Panel panel => [("Background", panel.Background)],
        ContentPresenter presenter =>
            [("Background", presenter.Background), ("BorderBrush", presenter.BorderBrush), ("Foreground", presenter.Foreground)],
        Shape shape => [("Fill", shape.Fill), ("Stroke", shape.Stroke)],
        IconElement icon => [("Foreground", icon.Foreground)],
        Control control => [("Background", control.Background), ("BorderBrush", control.BorderBrush), ("Foreground", control.Foreground)],
        _ => [],
    };

    static List<Inline> Inlines(Inline inline) => inline is Span span ? [inline, .. span.Inlines.SelectMany(Inlines)] : [inline];

    static List<(string Name, Brush? Brush)> Highlighter(TextHighlighter highlighter, int index) =>
        [($"Highlighter{index}.Background", highlighter.Background), ($"Highlighter{index}.Foreground", highlighter.Foreground)];
}
