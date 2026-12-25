using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>
/// A text with links and code that a person can select and copy as a whole. The content is one or more Paragraph. A Run with
/// <c>CfProseText.IsCode</c> has the surface of a <see cref="CfCode"/>, but it is a part of the text and can have several lines.
/// </summary>
[ContentProperty(Name = nameof(Blocks))]
public sealed partial class CfProseText : Panel
{
    /// <summary>Shows a Run as code.</summary>
    public static readonly DependencyProperty IsCodeProperty =
        DependencyProperty.RegisterAttached("IsCode", typeof(bool), typeof(CfProseText), new(false, (target, _) => MarkCode(target)));

    /// <summary>The horizontal position of the lines.</summary>
    public static readonly DependencyProperty TextAlignmentProperty = DependencyProperty.Register(
        nameof(TextAlignment), typeof(TextAlignment), typeof(CfProseText),
        new(TextAlignment.Start, (target, args) => ((CfProseText)target).text.TextAlignment = (TextAlignment)args.NewValue));

    readonly Canvas marks = new();
    readonly RichTextBlock text = new() { Style = (Style)Application.Current.Resources["CfProseRichTextStyle"] };

    /// <summary>Creates the text.</summary>
    public CfProseText()
    {
        Children.Add(marks);
        Children.Add(text);
        AutomationProperties.SetAccessibilityView(marks, AccessibilityView.Raw);
        text.SizeChanged += (_, _) => Draw();
        Loaded += (_, _) => DispatcherQueue.TryEnqueue(Draw);
        ActualThemeChanged += (_, _) => InvalidateMeasure();
    }

    /// <summary>The paragraphs.</summary>
    public BlockCollection Blocks => text.Blocks;

    /// <inheritdoc cref="TextAlignmentProperty"/>
    public TextAlignment TextAlignment { get => (TextAlignment)GetValue(TextAlignmentProperty); set => SetValue(TextAlignmentProperty, value); }

#pragma warning disable CS1591 // The property has the documentation.
    public static bool GetIsCode(Run element) => (bool)element.GetValue(IsCodeProperty);
    public static void SetIsCode(Run element, bool value) => element.SetValue(IsCodeProperty, value);
#pragma warning restore CS1591

    /// <summary>The text block. Its colors and sizes belong to this control.</summary>
    internal RichTextBlock Text => text;

    /// <summary>The weak color of a quote.</summary>
    internal bool IsMuted
    {
        get;
        set
        {
            if (field == value) return;
            field = value;
            text.SetBrush(RichTextBlock.ForegroundProperty, value ? CfColor.TextMuted : CfColor.Text);
        }
    }

    /// <summary>The text of a <see cref="CfProse"/> with IsNote.</summary>
    internal void MakeNote()
    {
        if (isNote) return;
        isNote = true;
        text.SetResource(RichTextBlock.FontSizeProperty, "CfFontSm").SetResource(RichTextBlock.LineHeightProperty, "CfLineSm");
        IsMuted = true;
    }

    bool isNote;

    /// <summary>The text of a table: smaller, and strong in the header.</summary>
    internal void MakeCell(bool isHeader)
    {
        text.SetResource(RichTextBlock.FontSizeProperty, "CfFontSm").SetResource(RichTextBlock.LineHeightProperty, "CfLineSm");
        if (!isHeader) return;
        text.FontWeight = Microsoft.UI.Text.FontWeights.SemiBold;
        text.SetBrush(RichTextBlock.ForegroundProperty, CfColor.TextStrong);
    }

    static void MarkCode(DependencyObject target)
    {
        if (target is Run run) run.FontFamily = (FontFamily)Application.Current.Resources["CfFontMono"];
    }

    static IEnumerable<Run> Codes(IEnumerable<Inline> inlines) => inlines.SelectMany(inline => inline switch
    {
        Run run when GetIsCode(run) => new[] { run },
        Span span => Codes(span.Inlines),
        _ => Array.Empty<Run>(),
    });

    IEnumerable<Run> Codes() => text.Blocks.OfType<Paragraph>().SelectMany(paragraph => Codes(paragraph.Inlines));

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        foreach (var run in Codes())
        {
            var size = Math.Round(text.FontSize * 0.9, 2);
            if (Math.Abs(run.FontSize - size) > 0.01) run.FontSize = size;
        }
        // With lines of one height, a picture in the text would cover the lines above it.
        var hasElements = text.Blocks.OfType<Paragraph>().Any(paragraph => HasElement(paragraph.Inlines));
        var stacking = hasElements ? LineStackingStrategy.MaxHeight : LineStackingStrategy.BaselineToBaseline;
        if (text.LineStackingStrategy != stacking) text.LineStackingStrategy = stacking;
        marks.Measure(available);
        text.Measure(available);
        top = 0;
        if (hasElements) return text.DesiredSize;
        // The font of the code is higher than the font of the text. Each line keeps its distance to the line before, so only the
        // place of the first one is different. This puts it where a line without code would be.
        plain.FontSize = text.FontSize;
        plain.LineHeight = text.LineHeight;
        plain.Measure(new(double.PositiveInfinity, double.PositiveInfinity));
        top = plain.BaselineOffset - text.BaselineOffset;
        var under = text.DesiredSize.Height - text.BaselineOffset;
        // The last line can have code, too.
        var height = text.Blocks.Count == 1 ? Math.Floor(under / text.LineHeight + 0.01) * text.LineHeight + text.LineHeight : text.DesiredSize.Height + top;
        // Without a paragraph the text has no height, but it can have a baseline.
        return new(text.DesiredSize.Width, Math.Max(0, height));
    }

    static bool HasElement(IEnumerable<Inline> inlines) =>
        inlines.Any(inline => inline is InlineUIContainer || inline is Span span && HasElement(span.Inlines));

    readonly TextBlock plain = new() { Text = "x", Style = (Style)Application.Current.Resources["CfTextMdStyle"] };
    double top;

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        marks.Arrange(new(0, 0, size.Width, size.Height));
        text.Arrange(new(0, top, size.Width, Math.Max(size.Height - top, text.DesiredSize.Height)));
        return size;
    }

    /// <summary>
    /// Draws the surfaces of the code behind the text. A highlighter of WinUI has the height of the line and no round corners.
    /// </summary>
    void Draw()
    {
        marks.Children.Clear();
        if (!IsLoaded || text.ActualWidth == 0) return;
        foreach (var run in Codes())
        {
            Rect? line = null;
            for (var index = 0; index < run.Text.Length; index++)
            {
                var start = run.ContentStart.GetPositionAtOffset(index, LogicalDirection.Forward)?.GetCharacterRect(LogicalDirection.Forward);
                var end = run.ContentStart.GetPositionAtOffset(index + 1, LogicalDirection.Backward)?.GetCharacterRect(LogicalDirection.Backward);
                if (start is not { } first || end is not { } second) continue;
                var left = Math.Min(first.Left, second.Left);
                // The space at the end of a line has its end on the next line.
                var letter = Math.Abs(first.Top - second.Top) > 1 ? new Rect(first.Left, first.Top, 0, first.Height)
                    : new Rect(left, first.Top, Math.Max(first.Right, second.Right) - left, first.Height);
                if (line is { } current && Math.Abs(current.Top - letter.Top) < 1)
                {
                    current.Union(letter);
                    line = current;
                }
                else
                {
                    Add(line);
                    line = letter;
                }
            }
            Add(line);
        }

        void Add(Rect? line)
        {
            if (line is not { Width: > 0 } rect) return;
            var height = Math.Min(rect.Height, Math.Round(text.FontSize * 1.3));
            const double side = 2;
            var mark = new Border { Width = rect.Width + 2 * side, Height = height }.SetBrush(Border.BackgroundProperty, CfColor.SurfaceMuted)
                .SetResource(Border.CornerRadiusProperty, "CfRadiusXs");
            Canvas.SetLeft(mark, rect.Left - side);
            Canvas.SetTop(mark, top + rect.Top + (rect.Height - height) / 2);
            marks.Children.Add(mark);
        }
    }
}
