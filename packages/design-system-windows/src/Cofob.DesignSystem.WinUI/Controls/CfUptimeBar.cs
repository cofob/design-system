using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;

namespace Cofob.DesignSystem;

/// <summary>One period of a CfUptimeBar.</summary>
/// <param name="Label">The name of the period, such as "3 December".</param>
/// <param name="Status">The status in words, such as "Operational". The summary counts equal texts.</param>
/// <param name="Tone">The color and the height of the bar.</param>
/// <param name="Description">More details, such as "14 minutes of downtime".</param>
public sealed record CfUptimePeriod(string Label, string Status, CfTone Tone = CfTone.Default, string Description = "");

/// <summary>One bar for the status of each period. The pointer and the arrow keys show the details of a period.</summary>
public sealed partial class CfUptimeBar : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfUptimeBar), new(value, (target, _) => ((CfUptimeBar)target).Update()));

    /// <summary>The periods from the oldest to the newest.</summary>
    public static readonly DependencyProperty PeriodsProperty = Register(nameof(Periods), typeof(IReadOnlyList<CfUptimePeriod>), null);

    /// <summary>The name of the service.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    /// <summary>A text next to the label, such as "99.97%".</summary>
    public static readonly DependencyProperty ValueTextProperty = Register(nameof(ValueText), typeof(string), "");

    /// <summary>The text under the bars. Without it, it is the number of periods with each status.</summary>
    public static readonly DependencyProperty SummaryProperty = Register(nameof(Summary), typeof(string), "");

    readonly List<Rectangle> bars = [];
    readonly Rectangle outline = new() { StrokeThickness = 2, RadiusX = 2, RadiusY = 2 };
    int? active;

    /// <summary>Creates the bar.</summary>
    public CfUptimeBar()
    {
        DefaultStyleKey = typeof(CfUptimeBar);
        Loaded += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfUptimePeriod>? Periods { get => (IReadOnlyList<CfUptimePeriod>?)GetValue(PeriodsProperty); set => SetValue(PeriodsProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value ?? ""); }
    public string ValueText { get => (string)GetValue(ValueTextProperty); set => SetValue(ValueTextProperty, value ?? ""); }
    public string Summary { get => (string)GetValue(SummaryProperty); set => SetValue(SummaryProperty, value ?? ""); }
#pragma warning restore CS1591

    IReadOnlyList<CfUptimePeriod> All => Periods ?? Array.Empty<CfUptimePeriod>();

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        var place = (Canvas)GetTemplateChild("Place");
        place.SizeChanged += (_, _) => Arrange();
        bars.Clear();
        var plot = Plot!;
        plot.Find = part => (int)(part * All.Count);
        plot.Moved += index =>
        {
            active = index;
            if (plot.Selected is { } selected) Describe(selected);
            ShowActive();
        };
        Describe(All.Count - 1);
        Update();
    }

    CfPlot? Plot => GetTemplateChild("Plot") as CfPlot;

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label);

    internal static string TextOf(CfUptimePeriod period) =>
        $"{period.Label}: {period.Status}{(period.Description.Length > 0 ? $", {period.Description}" : "")}";

    /// <summary>The number of periods with each status, the most frequent first.</summary>
    internal static string Summarize(IEnumerable<CfUptimePeriod> periods) => string.Join(", ", periods
        .GroupBy(period => period.Status).OrderByDescending(group => group.Count()).Select(group => $"{group.Key}: {CfFormat.Number(group.Count())}"));

    void Describe(int index)
    {
        index = Math.Clamp(index, 0, Math.Max(0, All.Count - 1));
        Plot!.Describe(index, index < All.Count ? TextOf(All[index]) : "");
    }

    void Update()
    {
        if (Plot is not { } plot) return;
        var place = (Canvas)GetTemplateChild("Place");
        if (All.Count != bars.Count)
        {
            // The newest period is the first that assistive technology reads.
            Describe(All.Count - 1);
            place.Children.Clear();
            bars.Clear();
            for (var index = 0; index < All.Count; index++) bars.Add(new() { RadiusX = 1, RadiusY = 1 });
            foreach (var bar in bars) place.Children.Add(bar);
            place.Children.Add(outline.SetBrush(Shape.StrokeProperty, CfColor.TextStrong));
        }
        plot.Count = All.Count;
        plot.Label = Label;
        plot.Visibility = Show(All.Count > 0);
        if (active >= All.Count) active = null;
        Describe(plot.Index);
        ((TextBlock)GetTemplateChild("LabelText")).Text = Label;
        var value = (TextBlock)GetTemplateChild("ValueText");
        value.Text = ValueText;
        value.Visibility = Show(ValueText.Length > 0);
        ((TextBlock)GetTemplateChild("SummaryText")).Text = Summary.Length > 0 ? Summary : Summarize(All);
        for (var index = 0; index < bars.Count; index++) bars[index].SetBrush(Shape.FillProperty, CfTones.Chart(All[index].Tone));
        Arrange();

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <summary>A problem is higher, so that nobody needs its color.</summary>
    static double Share(CfTone tone) => tone switch
    {
        CfTone.Accent or CfTone.Info or CfTone.Success => 0.6,
        CfTone.Warning => 0.8,
        CfTone.Danger => 1,
        _ => 0.35,
    };

    void Arrange()
    {
        var place = (Canvas)GetTemplateChild("Place");
        if (bars.Count == 0 || place.ActualWidth == 0) return;
        var gap = place.ActualWidth >= 512 ? 2 : 1;
        var width = Math.Max(1, (place.ActualWidth - gap * (bars.Count - 1)) / bars.Count);
        for (var index = 0; index < bars.Count; index++)
        {
            var height = place.ActualHeight * Share(All[index].Tone);
            (bars[index].Width, bars[index].Height) = (width, height);
            CfDraw.Place(bars[index], index * (width + gap), place.ActualHeight - height);
        }
        ShowActive();
    }

    void ShowActive()
    {
        var period = active is { } index && index < All.Count ? All[index] : null;
        ((UIElement)GetTemplateChild("SummaryText")).Opacity = period is null ? 1 : 0;
        ((TextBlock)GetTemplateChild("DetailText")).Text = period is null ? "" : TextOf(period);
        outline.Visibility = period is null ? Visibility.Collapsed : Visibility.Visible;
        if (period is null) return;
        var bar = bars[active!.Value];
        (outline.Width, outline.Height) = (bar.Width + 6, bar.Height + 6);
        CfDraw.Place(outline, Canvas.GetLeft(bar) - 3, Canvas.GetTop(bar) - 3);
    }
}
