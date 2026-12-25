using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;

namespace Cofob.DesignSystem;

/// <summary>Events in the order of their time. The items are CfTimelineItem, or data with an ItemTemplate.</summary>
public sealed partial class CfTimeline : ItemsControl
{
    /// <summary>Creates the timeline.</summary>
    public CfTimeline()
    {
        DefaultStyleKey = typeof(CfTimeline);
        Items.VectorChanged += (_, _) => Update();
        Loaded += (_, _) => Update();
    }

    /// <inheritdoc/>
    protected override bool IsItemItsOwnContainerOverride(object item) => item is CfTimelineItem;

    /// <inheritdoc/>
    protected override DependencyObject GetContainerForItemOverride() => new CfTimelineItem();

    /// <inheritdoc/>
    protected override void PrepareContainerForItemOverride(DependencyObject element, object item)
    {
        base.PrepareContainerForItemOverride(element, item);
        Place((CfTimelineItem)element, IndexFromContainer(element));
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, null, AutomationControlType.List);

    void Update()
    {
        for (var index = 0; index < Items.Count; index++)
        {
            if (ContainerFromIndex(index) is CfTimelineItem item) Place(item, index);
        }
    }

    void Place(CfTimelineItem item, int index)
    {
        item.IsLast = index == Items.Count - 1;
        AutomationProperties.SetPositionInSet(item, index + 1);
        AutomationProperties.SetSizeOfSet(item, Items.Count);
    }
}

/// <summary>One event of a CfTimeline. The content is the text under the title. Cf.Tone sets the color of the marker.</summary>
public sealed partial class CfTimelineItem : ContentControl, ICfLook
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfTimelineItem), new(value, (target, _) => ((CfTimelineItem)target).Update()));

    /// <summary>What happened: a text, or an element such as a HyperlinkButton.</summary>
    public static readonly DependencyProperty TitleProperty = Register(nameof(Title), typeof(object), "");

    /// <summary>When it happened: a text, or an element such as a TextBlock with Cf.RelativeTime.</summary>
    public static readonly DependencyProperty TimeProperty = Register(nameof(Time), typeof(object), "");

    /// <summary>A short text or an icon in the marker. Without it the marker shows the tone.</summary>
    public static readonly DependencyProperty MarkerProperty = Register(nameof(Marker), typeof(object), null);

    /// <summary>The tone in words, for assistive technology. Without it the text is in English.</summary>
    public static readonly DependencyProperty ToneLabelProperty = Register(nameof(ToneLabel), typeof(string), "");

    /// <summary>Creates the event.</summary>
    public CfTimelineItem() => DefaultStyleKey = typeof(CfTimelineItem);

    /// <inheritdoc cref="TitleProperty"/>
    public object Title { get => GetValue(TitleProperty); set => SetValue(TitleProperty, value); }

    /// <inheritdoc cref="TimeProperty"/>
    public object Time { get => GetValue(TimeProperty); set => SetValue(TimeProperty, value); }

    /// <inheritdoc cref="MarkerProperty"/>
    public object? Marker { get => GetValue(MarkerProperty); set => SetValue(MarkerProperty, value); }

    /// <inheritdoc cref="ToneLabelProperty"/>
    public string ToneLabel { get => (string)GetValue(ToneLabelProperty); set => SetValue(ToneLabelProperty, value); }

    /// <summary>The last event has no line under its marker.</summary>
    internal bool IsLast
    {
        get;
        set
        {
            field = value;
            Update();
        }
    }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override void OnContentChanged(object oldContent, object newContent)
    {
        base.OnContentChanged(oldContent, newContent);
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() =>
        new CfGroupPeer(this, () => string.Join(": ", ((string[])[Meaning, TextOf(Title)]).Where(text => text.Length > 0)), AutomationControlType.ListItem);

    void ICfLook.UpdateLook() => Update();

    string Meaning => ToneLabel.Length > 0 ? ToneLabel : Cf.GetTone(this) switch
    {
        CfTone.Info => "Information",
        CfTone.Success => "Success",
        CfTone.Warning => "Warning",
        CfTone.Danger => "Error",
        _ => "",
    };

    static string TextOf(object value) => value switch
    {
        string text => text,
        TextBlock block => block.Text,
        ContentControl { Content: string text } => text,
        UIElement element => AutomationProperties.GetName(element),
        _ => "",
    };

    void Update()
    {
        if (GetTemplateChild("Circle") is not Border circle) return;
        var tone = Cf.GetTone(this);
        var plain = tone is CfTone.Default or CfTone.Muted or CfTone.Subtle or CfTone.Accent;
        var (text, surface, border) = CfTones.Colors(tone);
        var marker = Marker ?? tone switch { CfTone.Info => "i", CfTone.Success => "✓", CfTone.Warning => "!", CfTone.Danger => "×", _ => null };
        var color = !plain || tone == CfTone.Accent ? text : marker is null ? CfColor.TextSubtle : CfColor.TextMuted;
        var dot = (Ellipse)GetTemplateChild("Dot");
        dot.Visibility = Show(marker is null);
        dot.SetBrush(Shape.FillProperty, color);
        var icon = marker as IconElement;
        var box = (Viewbox)GetTemplateChild("MarkerIcon");
        if (box.Child != icon) box.Child = icon;
        var label = (TextBlock)GetTemplateChild("MarkerText");
        label.Text = marker as string ?? "";
        label.SetBrush(TextBlock.ForegroundProperty, color);
        icon?.SetBrush(IconElement.ForegroundProperty, color);
        circle.BorderThickness = new(marker is null || tone == CfTone.Accent ? 0 : 1);
        circle.SetBrush(Border.BorderBrushProperty, plain ? CfColor.BorderStrong : border);
        if (marker is null) circle.ClearResource(Border.BackgroundProperty);
        else circle.SetBrush(Border.BackgroundProperty, plain ? CfColor.SurfaceRaised : surface);

        ((UIElement)GetTemplateChild("Line")).Visibility = Show(!IsLast);
        Fill("Time", Time);
        Fill("Title", Title);
        ((UIElement)GetTemplateChild("Body")).Visibility = Show(Content is not null and not "");
        ((FrameworkElement)GetTemplateChild("Texts")).SetResource(MarginProperty, "CfSpace6", space => new Thickness(0, 0, 0, IsLast ? 0 : (double)space));

        void Fill(string part, object value)
        {
            var text = (TextBlock)GetTemplateChild(part + "Text");
            var host = (ContentPresenter)GetTemplateChild(part + "Host");
            text.Text = value as string ?? "";
            text.Visibility = Show(text.Text.Length > 0);
            host.Content = value as UIElement;
            host.Visibility = Show(host.Content is not null);
        }

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }
}
