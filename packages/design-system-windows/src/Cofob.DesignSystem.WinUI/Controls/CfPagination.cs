using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Windows.Foundation;

namespace Cofob.DesignSystem;

/// <summary>Buttons for the pages of a list.</summary>
public sealed partial class CfPagination : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfPagination), new(value, (target, _) => ((CfPagination)target).Update()));

    /// <summary>The current page. The first one is 1.</summary>
    public static readonly DependencyProperty PageProperty = Register(nameof(Page), typeof(int), 1);

    /// <summary>The number of pages.</summary>
    public static readonly DependencyProperty TotalPagesProperty = Register(nameof(TotalPages), typeof(int), 1);

    /// <summary>The number of pages before and after the current one. The first and the last page are always there.</summary>
    public static readonly DependencyProperty SiblingCountProperty = Register(nameof(SiblingCount), typeof(int), 1);

    /// <summary>Texts in place of the numbers. Each of them is a page.</summary>
    public static readonly DependencyProperty LabelsProperty = Register(nameof(Labels), typeof(object), null);

    /// <summary>The text of the button for the page before.</summary>
    public static readonly DependencyProperty PreviousLabelProperty = Register(nameof(PreviousLabel), typeof(string), "Previous");

    /// <summary>The text of the button for the page after.</summary>
    public static readonly DependencyProperty NextLabelProperty = Register(nameof(NextLabel), typeof(string), "Next");

    /// <summary>The word before the number, for assistive technology.</summary>
    public static readonly DependencyProperty PageLabelProperty = Register(nameof(PageLabel), typeof(string), "Page");

    readonly CfNavLink previous, next;
    readonly Dictionary<int, CfNavLink> pages = [];

    /// <summary>Creates the control.</summary>
    public CfPagination()
    {
        DefaultStyleKey = typeof(CfPagination);
        previous = Create(() => Page - 1);
        next = Create(() => Page + 1);
    }

    /// <inheritdoc cref="PageProperty"/>
    public int Page { get => (int)GetValue(PageProperty); set => SetValue(PageProperty, value); }

    /// <inheritdoc cref="TotalPagesProperty"/>
    public int TotalPages { get => (int)GetValue(TotalPagesProperty); set => SetValue(TotalPagesProperty, value); }

    /// <inheritdoc cref="SiblingCountProperty"/>
    public int SiblingCount { get => (int)GetValue(SiblingCountProperty); set => SetValue(SiblingCountProperty, value); }

    /// <inheritdoc cref="LabelsProperty"/>
    public IList<string>? Labels { get => (IList<string>?)GetValue(LabelsProperty); set => SetValue(LabelsProperty, value); }

    /// <inheritdoc cref="PreviousLabelProperty"/>
    public string PreviousLabel { get => (string)GetValue(PreviousLabelProperty); set => SetValue(PreviousLabelProperty, value); }

    /// <inheritdoc cref="NextLabelProperty"/>
    public string NextLabel { get => (string)GetValue(NextLabelProperty); set => SetValue(NextLabelProperty, value); }

    /// <inheritdoc cref="PageLabelProperty"/>
    public string PageLabel { get => (string)GetValue(PageLabelProperty); set => SetValue(PageLabelProperty, value); }

    /// <summary>A person selected another page. Page has its number.</summary>
    public event EventHandler? PageChanged;

    int Last => Math.Max(1, Labels?.Count ?? TotalPages);

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfLandmarkPeer(this);

    CfNavLink Create(Func<int> page)
    {
        // The focus stays on a button that has no page any more.
        var button = new CfNavLink { AllowFocusWhenDisabled = true };
        button.Click += (_, _) =>
        {
            var target = Math.Clamp(page(), 1, Last);
            if (target == Page) return;
            Page = target;
            PageChanged?.Invoke(this, EventArgs.Empty);
        };
        return button;
    }

    /// <summary>The first and the last page, and those around the current one. A gap of one page shows the page.</summary>
    internal static IEnumerable<int> Visible(int page, int last, int siblings)
    {
        var (start, end) = (Math.Max(1, page - siblings), Math.Min(last, page + siblings));
        if (start <= 3) start = 1;
        if (end >= last - 2) end = last;
        if (start > 1) yield return 1;
        for (var value = start; value <= end; value++) yield return value;
        if (end < last) yield return last;
    }

    void Update()
    {
        if (GetTemplateChild("Parts") is not CfInline parts) return;
        var wanted = new List<UIElement> { previous };
        var before = 0;
        foreach (var page in Labels is null ? Visible(Math.Clamp(Page, 1, Last), Last, SiblingCount) : Enumerable.Range(1, Last))
        {
            if (page - before > 1) wanted.Add(Gap());
            before = page;
            if (!pages.TryGetValue(page, out var button)) pages[page] = button = Create(() => page);
            button.Content = Labels?[page - 1] ?? CfFormat.Number(page);
            AutomationProperties.SetName(button, Labels is null ? $"{PageLabel} {page}" : "");
            button.IsCurrent = page == Page;
            wanted.Add(button);
        }
        wanted.Add(next);
        (previous.Content, previous.IsEnabled) = (PreviousLabel, Page > 1);
        (next.Content, next.IsEnabled) = (NextLabel, Page < Last);
        foreach (var button in wanted.OfType<CfNavLink>()) Cf.UseStyle(button, "CfPageStyle");

        // A button that stays in the row keeps the focus.
        foreach (var child in parts.Children.Where(child => !wanted.Contains(child)).ToArray()) parts.Children.Remove(child);
        for (var index = 0; index < wanted.Count; index++)
        {
            if (!parts.Children.Contains(wanted[index])) parts.Children.Insert(index, wanted[index]);
        }

        UIElement Gap() => new TextBlock
        {
            Text = "…",
            TextAlignment = TextAlignment.Center,
            VerticalAlignment = VerticalAlignment.Center,
        }.SetResource(MinWidthProperty, "CfControlHeightMd").SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted);
    }
}

/// <summary>The links to the page before and the page after. In a narrow space they are under each other.</summary>
public sealed partial class CfPageLinks : Panel
{
    double Space => CfResources.Number(this, "CfSpace4");

    bool IsNarrow(double width) => width < 2 * 192 * CfResources.Number(this, "CfDensityScale") + Space;

    /// <inheritdoc/>
    protected override Size MeasureOverride(Size available)
    {
        var narrow = IsNarrow(available.Width);
        double width = 0, height = 0;
        foreach (var child in Children)
        {
            child.Measure(new(narrow ? available.Width : (available.Width - Space) / 2, double.PositiveInfinity));
            width = Math.Max(width, child.DesiredSize.Width);
            height = narrow ? height + child.DesiredSize.Height + (height > 0 ? Space : 0) : Math.Max(height, child.DesiredSize.Height);
        }
        return new(double.IsInfinity(available.Width) ? 2 * width + Space : available.Width, height);
    }

    /// <inheritdoc/>
    protected override Size ArrangeOverride(Size size)
    {
        var narrow = IsNarrow(size.Width);
        double top = 0;
        foreach (var child in Children)
        {
            var isNext = child is CfPageLink { IsNext: true };
            child.Arrange(new(isNext ? size.Width - child.DesiredSize.Width : 0, top, child.DesiredSize.Width, child.DesiredSize.Height));
            if (narrow) top += child.DesiredSize.Height + Space;
        }
        return size;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfLandmarkPeer(this);
}

/// <summary>One link of CfPageLinks. The content is the title of the page.</summary>
public sealed partial class CfPageLink : HyperlinkButton
{
    /// <summary>The text over the title. Without it, it is Previous or Next.</summary>
    public static readonly DependencyProperty LabelProperty = DependencyProperty.Register(
        nameof(Label), typeof(string), typeof(CfPageLink), new("", (target, _) => ((CfPageLink)target).Update()));

    /// <summary>The page comes after the current one. The link is at the end of the line.</summary>
    public static readonly DependencyProperty IsNextProperty = DependencyProperty.Register(
        nameof(IsNext), typeof(bool), typeof(CfPageLink), new(false, (target, _) => ((CfPageLink)target).Update()));

    /// <summary>Creates the link.</summary>
    public CfPageLink() => DefaultStyleKey = typeof(CfPageLink);

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }

    /// <inheritdoc cref="IsNextProperty"/>
    public bool IsNext { get => (bool)GetValue(IsNextProperty); set => SetValue(IsNextProperty, value); }

    string Text => Label.Length > 0 ? Label : IsNext ? "Next" : "Previous";

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    void Update()
    {
        AutomationProperties.SetName(this, $"{Text}: {Content}");
        if (GetTemplateChild("LabelText") is not TextBlock label) return;
        label.Text = Text;
        label.TextAlignment = IsNext ? TextAlignment.End : TextAlignment.Start;
        ((ContentPresenter)GetTemplateChild("Title")).HorizontalAlignment = IsNext ? HorizontalAlignment.Right : HorizontalAlignment.Left;
        (Parent as CfPageLinks)?.InvalidateArrange();
    }

    /// <inheritdoc/>
    protected override void OnContentChanged(object oldContent, object newContent)
    {
        base.OnContentChanged(oldContent, newContent);
        Update();
    }
}
