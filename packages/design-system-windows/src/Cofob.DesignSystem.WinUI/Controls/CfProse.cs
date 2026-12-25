using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>The largest width of a <see cref="CfProse"/>.</summary>
public enum CfProseSize
{
    /// <summary>672, a good length for the lines of an article.</summary>
    Narrow,

    /// <summary>1024, for wide tables and code.</summary>
    Default,

    /// <summary>The width of the parent.</summary>
    Full,
}

/// <summary>
/// The text of an article with the correct space between its elements. The children are a TextBlock with or without
/// <c>Cf.Heading</c>, <see cref="CfProseText"/>, <see cref="CfProseList"/>, <see cref="CfProseQuote"/>, <see cref="CfProseCode"/>,
/// <see cref="CfProseTable"/>, <see cref="CfProseDefinition"/>, <see cref="CfFigure"/>, <see cref="CfSeparator"/>, and any other control.
/// </summary>
public sealed partial class CfProse : Panel
{
    /// <summary>The largest width.</summary>
    public static readonly DependencyProperty SizeProperty =
        DependencyProperty.Register(nameof(Size), typeof(CfProseSize), typeof(CfProse), new(CfProseSize.Narrow, Invalidate));

    /// <summary>Limits the length of the lines of text, but not the width of code and tables.</summary>
    public static readonly DependencyProperty IsTextReadableProperty =
        DependencyProperty.Register(nameof(IsTextReadable), typeof(bool), typeof(CfProse), new(false, Invalidate));

    /// <summary>Smaller text with a weak color, for example for footnotes.</summary>
    public static readonly DependencyProperty IsNoteProperty =
        DependencyProperty.Register(nameof(IsNote), typeof(bool), typeof(CfProse), new(false, Invalidate));

    /// <summary>Creates the text.</summary>
    public CfProse()
    {
        ActualThemeChanged += (_, _) => InvalidateMeasure();
        // The place in a list or a quote is known only in the window.
        Loaded += (_, _) => InvalidateMeasure();
    }

    /// <inheritdoc cref="SizeProperty"/>
    public CfProseSize Size { get => (CfProseSize)GetValue(SizeProperty); set => SetValue(SizeProperty, value); }

    /// <inheritdoc cref="IsTextReadableProperty"/>
    public bool IsTextReadable { get => (bool)GetValue(IsTextReadableProperty); set => SetValue(IsTextReadableProperty, value); }

    /// <inheritdoc cref="IsNoteProperty"/>
    public bool IsNote { get => (bool)GetValue(IsNoteProperty); set => SetValue(IsNoteProperty, value); }

    static void Invalidate(DependencyObject target, DependencyPropertyChangedEventArgs args) => ((UIElement)target).InvalidateMeasure();

    /// <summary>The content of a list item. Its texts are closer to each other.</summary>
    internal bool IsInItem { get; init; }

    /// <summary>The size of the text. The spaces follow it.</summary>
    internal static double Em(FrameworkElement element) => CfResources.Number(element, "CfFontMd");

    readonly List<double> tops = [];

    double Limit(double available) => Math.Min(available, Size switch
    {
        CfProseSize.Narrow => CfResources.Number(this, "CfContentNarrow"),
        CfProseSize.Default => CfResources.Number(this, "CfContentDefault"),
        _ => double.PositiveInfinity,
    });

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var width = Limit(available.Width);
        var em = Em(this);
        var (isNote, isMuted) = (IsNote || IsInNote(this), Parents(this).Any(parent => parent is CfProseQuote));
        double height = 0, widest = 0, before = 0;
        UIElement? last = null;
        tops.Clear();
        foreach (var child in Children)
        {
            if (child.Visibility == Visibility.Collapsed)
            {
                tops.Add(height);
                continue;
            }
            Prepare(child, isMuted, isNote);
            var (top, bottom) = Space(child, em);
            if (child is CfProseDefinition && last is not CfProseDefinition) top = em;
            if (last is CfProseDefinition && child is not CfProseDefinition) before = em;
            if (last is not null) height += Math.Max(before, top);
            tops.Add(height);
            child.Measure(new(IsTextReadable && IsText(child) ? Math.Min(width, 38 * em) : width, double.PositiveInfinity));
            height += child.DesiredSize.Height;
            widest = Math.Max(widest, child.DesiredSize.Width);
            (before, last) = (bottom, child);
        }
        return new(double.IsFinite(width) ? width : widest, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var width = Limit(size.Width);
        var readable = 38 * Em(this);
        for (var index = 0; index < Children.Count && index < tops.Count; index++)
        {
            var child = Children[index];
            child.Arrange(new(0, tops[index], IsTextReadable && IsText(child) ? Math.Min(width, readable) : width, child.DesiredSize.Height));
        }
        return size;
    }

    static bool IsText(UIElement child) => child is TextBlock or CfProseText or CfProseList or CfProseQuote or CfProseDefinition;

    (double Top, double Bottom) Space(UIElement child, double em) => child switch
    {
        TextBlock text when Cf.GetHeading(text) > 0 => (text.FontSize * 1.5, text.FontSize * 0.5),
        TextBlock or RichTextBlock or CfProseText or CfProseList when IsInItem => (em * 0.375, em * 0.375),
        CfProseDefinition => (em * 0.75, 0),
        CfSeparator => (em * 2, em * 2),
        TextBlock or RichTextBlock or CfProseText or CfProseList or CfProseQuote or CfProseCode or CfProseTable => (em, em),
        _ => (em * 1.5, em * 1.5),
    };

    void Prepare(UIElement child, bool isMuted, bool isNote)
    {
        switch (child)
        {
            case TextBlock text when Cf.GetHeading(text) is > 0 and var level:
                if (Cf.GetHeadingSize(text) is null) UseStyle(text, $"CfProseHeading{level}Style");
                break;
            case TextBlock text:
                UseStyle(text, isNote ? "CfProseNoteStyle" : "CfProseTextStyle");
                if (isMuted) text.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
                break;
            case CfProseText text:
                if (isNote) text.MakeNote();
                else text.IsMuted = isMuted;
                break;
        }
    }

    static readonly DependencyProperty OwnStyleProperty = DependencyProperty.RegisterAttached("OwnStyle", typeof(bool), typeof(CfProse), new(false));

    /// <summary>Replaces the style of Cf.Heading and Cf.Size one time. A style that the application sets later stays.</summary>
    internal static void UseStyle(FrameworkElement element, string key)
    {
        if ((bool)element.GetValue(OwnStyleProperty)) return;
        element.SetValue(OwnStyleProperty, true);
        element.Style = (Style)Application.Current.Resources[key];
    }

    internal static bool IsInNote(DependencyObject element) => Parents(element).Any(parent => parent is CfProse { IsNote: true });

    internal static IEnumerable<DependencyObject> Parents(DependencyObject element)
    {
        for (var parent = VisualTreeHelper.GetParent(element); parent is not null; parent = VisualTreeHelper.GetParent(parent)) yield return parent;
    }

    /// <inheritdoc/>
    protected override AutomationPeer? OnCreateAutomationPeer() => IsInItem ? null : new CfGroupPeer(this);
}
