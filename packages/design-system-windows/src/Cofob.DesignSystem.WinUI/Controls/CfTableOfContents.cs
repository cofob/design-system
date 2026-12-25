using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>A link to a section, for a <see cref="CfTableOfContents"/>. The children are its subsections.</summary>
[ContentProperty(Name = nameof(Children))]
public sealed partial class CfTableOfContentsItem : DependencyObject
{
    /// <summary>The name of the section.</summary>
    public static readonly DependencyProperty LabelProperty =
        DependencyProperty.Register(nameof(Label), typeof(string), typeof(CfTableOfContentsItem), new(""));

    /// <summary>The heading of the section.</summary>
    public static readonly DependencyProperty TargetProperty =
        DependencyProperty.Register(nameof(Target), typeof(FrameworkElement), typeof(CfTableOfContentsItem), new(null));

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }

    /// <inheritdoc cref="TargetProperty"/>
    public FrameworkElement? Target { get => (FrameworkElement?)GetValue(TargetProperty); set => SetValue(TargetProperty, value); }

    /// <summary>The subsections.</summary>
    public IList<CfTableOfContentsItem> Children { get; } = new List<CfTableOfContentsItem>();
}

/// <summary>
/// Links to the sections of a page. The section that a person reads is active. The sections are in one ScrollViewer, and the
/// links are in it or next to it.
/// </summary>
[ContentProperty(Name = nameof(Items))]
public sealed partial class CfTableOfContents : Control
{
    // A heading becomes active in the upper part of the visible area.
    const double activation = 0.3;

    /// <summary>The title over the links.</summary>
    public static readonly DependencyProperty LabelProperty = DependencyProperty.Register(
        nameof(Label), typeof(string), typeof(CfTableOfContents), new("On this page", (target, _) => ((CfTableOfContents)target).ShowLinks()));

    /// <summary>The section that the person reads. It is null before the first section. The control and the application set it.</summary>
    public static readonly DependencyProperty ActiveItemProperty = DependencyProperty.Register(
        nameof(ActiveItem), typeof(CfTableOfContentsItem), typeof(CfTableOfContents), new(null, (target, _) => ((CfTableOfContents)target).OnActiveChanged()));

    readonly Dictionary<CfTableOfContentsItem, Button> links = [];
    ScrollViewer? scroller;
    CfTableOfContentsItem? requested, computed;
    bool wasAtEnd;

    /// <summary>Creates the links.</summary>
    public CfTableOfContents()
    {
        DefaultStyleKey = typeof(CfTableOfContents);
        Loaded += (_, _) => DispatcherQueue.TryEnqueue(Attach);
        Unloaded += (_, _) => Detach();
    }

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value ?? ""); }

    /// <inheritdoc cref="ActiveItemProperty"/>
    public CfTableOfContentsItem? ActiveItem
    {
        get => (CfTableOfContentsItem?)GetValue(ActiveItemProperty);
        set => SetValue(ActiveItemProperty, value);
    }

    /// <summary>The sections. Call <see cref="Refresh"/> after a change of a visible list.</summary>
    public IList<CfTableOfContentsItem> Items { get; } = new List<CfTableOfContentsItem>();

    /// <summary>Another section is active.</summary>
    public event EventHandler<CfTableOfContentsItem?>? ActiveItemChanged;

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        ShowLinks();
    }

    /// <summary>Shows changed items.</summary>
    public void Refresh()
    {
        ShowLinks();
        Attach();
    }

    static IEnumerable<CfTableOfContentsItem> All(IEnumerable<CfTableOfContentsItem> items) =>
        items.SelectMany(item => All(item.Children).Prepend(item));

    void ShowLinks()
    {
        if (GetTemplateChild("Links") is not StackPanel panel) return;
        var title = (TextBlock)GetTemplateChild("LabelText");
        title.Text = Label;
        title.Visibility = Label.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        panel.Children.Clear();
        links.Clear();
        Add(Items, 0);
        ShowActive();

        void Add(IEnumerable<CfTableOfContentsItem> items, int level)
        {
            foreach (var item in items)
            {
                var link = new Button { Style = (Style)Application.Current.Resources["CfContentsLinkStyle"], Content = item.Label };
                link.SetResource(PaddingProperty, $"CfContentsLinkPadding{Math.Min(level, 2)}");
                link.Click += (_, _) => Open(item);
                AutomationProperties.SetName(link, item.Label);
                AutomationProperties.SetLevel(link, level + 1);
                links[item] = link;
                panel.Children.Add(link);
                Add(item.Children, level + 1);
            }
        }
    }

    /// <summary>Scrolls to a section.</summary>
    void Open(CfTableOfContentsItem item)
    {
        requested = item;
        item.Target?.StartBringIntoView(new() { VerticalAlignmentRatio = 0, AnimationDesired = CfRing.AnimationsEnabled });
        Update();
    }

    void Attach()
    {
        Detach();
        scroller = All(Items).Select(item => item.Target).FirstOrDefault(target => target is not null) is { } first
            ? CfProse.Parents(first).OfType<ScrollViewer>().FirstOrDefault(parent => parent.VerticalScrollMode != ScrollMode.Disabled) : null;
        if (scroller is null) return;
        scroller.ViewChanged += OnViewChanged;
        scroller.SizeChanged += OnSizeChanged;
        Update();
    }

    void Detach()
    {
        if (scroller is null) return;
        scroller.ViewChanged -= OnViewChanged;
        scroller.SizeChanged -= OnSizeChanged;
        scroller = null;
    }

    void OnSizeChanged(object sender, SizeChangedEventArgs args) => Update();

    void OnViewChanged(object? sender, ScrollViewerViewChangedEventArgs args)
    {
        Update();
        // A person scrolled away from the section of the last click.
        if (!args.IsIntermediate && scroller is { } own && own.VerticalOffset < own.ScrollableHeight - 2) requested = null;
    }

    void Update()
    {
        if (scroller is null) return;
        var sections = All(Items).Where(item => item.Target is { IsLoaded: true }).ToList();
        var tops = sections.Select(item => item.Target!.TransformToVisual(scroller).TransformPoint(default).Y).ToList();
        var index = tops.FindLastIndex(top => top <= scroller.ViewportHeight * activation);
        var atEnd = scroller.VerticalOffset >= scroller.ScrollableHeight - 2;
        if (wasAtEnd && !atEnd) requested = null;
        wasAtEnd = atEnd;
        if (atEnd)
        {
            // The last sections are too short to come to the top. There the section of the last click is active, or the last one.
            var scrolled = scroller.VerticalOffset > 0;
            var asked = requested is null ? -1 : sections.IndexOf(requested);
            if (asked >= (scrolled ? Math.Max(index, 0) : 0)) index = asked;
            else if (scrolled) index = sections.Count - 1;
        }
        // The item that the application set stays until a person comes to another section.
        var next = index < 0 ? null : sections[index];
        if (next == computed) return;
        computed = next;
        ActiveItem = next;
    }

    void OnActiveChanged()
    {
        ShowActive();
        ActiveItemChanged?.Invoke(this, ActiveItem);
        if (ActiveItem is null || !links.TryGetValue(ActiveItem, out var link)) return;
        // The links can have a ScrollViewer of their own. They must not move the sections.
        if (CfProse.Parents(this).OfType<ScrollViewer>().FirstOrDefault() is { } own && own != scroller && scroller is not null && !CfProse.Parents(scroller).Contains(own))
        {
            var top = link.TransformToVisual(own).TransformPoint(default).Y;
            if (top < 0) own.ChangeView(null, own.VerticalOffset + top, null);
            else if (top + link.ActualHeight > own.ViewportHeight) own.ChangeView(null, own.VerticalOffset + top + link.ActualHeight - own.ViewportHeight, null);
        }
    }

    void ShowActive()
    {
        foreach (var (item, link) in links)
        {
            var active = item == ActiveItem;
            link.FontWeight = active ? FontWeights.SemiBold : FontWeights.Normal;
            AutomationProperties.SetItemStatus(link, active ? "Current section" : "");
            if (active)
            {
                link.SetBrush(ForegroundProperty, CfColor.Accent).SetBrush(BorderBrushProperty, CfColor.Accent);
            }
            else
            {
                link.ClearResource(ForegroundProperty);
                link.ClearResource(BorderBrushProperty);
            }
        }
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new Peer(this);

    /// <summary>A landmark for navigation, as on a web page.</summary>
    sealed partial class Peer(CfTableOfContents owner) : FrameworkElementAutomationPeer(owner)
    {
        protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Group;
        protected override AutomationLandmarkType GetLandmarkTypeCore() => AutomationLandmarkType.Navigation;
        protected override string GetNameCore() => AutomationProperties.GetName(owner) is { Length: > 0 } name ? name : owner.Label;
    }
}
