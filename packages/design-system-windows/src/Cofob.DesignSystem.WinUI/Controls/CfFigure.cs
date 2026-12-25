using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>The place of a caption.</summary>
public enum CfCaptionPosition
{
    /// <summary>Under the content.</summary>
    Bottom,

    /// <summary>Over the content.</summary>
    Top,
}

/// <summary>A picture, a code, or a table with a number, a caption, and a credit.</summary>
public sealed partial class CfFigure : ContentControl
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfFigure), new(value, (target, _) => ((CfFigure)target).Update()));

    /// <summary>The caption.</summary>
    public static readonly DependencyProperty CaptionProperty = Register(nameof(Caption), typeof(string), "");

    /// <summary>The number. It is after <see cref="Label"/>.</summary>
    public static readonly DependencyProperty NumberProperty = Register(nameof(Number), typeof(string), "");

    /// <summary>The word before the number.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Figure");

    /// <summary>The author of the picture.</summary>
    public static readonly DependencyProperty CreditProperty = Register(nameof(Credit), typeof(string), "");

    /// <summary>The place of the caption.</summary>
    public static readonly DependencyProperty CaptionPositionProperty =
        Register(nameof(CaptionPosition), typeof(CfCaptionPosition), CfCaptionPosition.Bottom);

    /// <summary>Creates the figure.</summary>
    public CfFigure()
    {
        DefaultStyleKey = typeof(CfFigure);
        ActualThemeChanged += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public string Caption { get => (string)GetValue(CaptionProperty); set => SetValue(CaptionProperty, value ?? ""); }
    public string Number { get => (string)GetValue(NumberProperty); set => SetValue(NumberProperty, value ?? ""); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value ?? ""); }
    public string Credit { get => (string)GetValue(CreditProperty); set => SetValue(CreditProperty, value ?? ""); }
    public CfCaptionPosition CaptionPosition { get => (CfCaptionPosition)GetValue(CaptionPositionProperty); set => SetValue(CaptionPositionProperty, value); }
#pragma warning restore CS1591

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    string Heading => Number.Length > 0 ? $"{Label} {Number}." : "";

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => $"{Heading} {Caption}".Trim());

    void Update()
    {
        if (GetTemplateChild("CaptionText") is not TextBlock text) return;
        text.Inlines.Clear();
        if (Heading.Length > 0)
        {
            text.Inlines.Add(new Run
            {
                Text = Heading,
                FontWeight = FontWeights.SemiBold,
                Foreground = (Brush)CfResources.Find(this, "CfTextStrongBrush"),
            });
        }
        if (Caption.Length > 0) text.Inlines.Add(new Run { Text = Heading.Length > 0 ? $" {Caption}" : Caption });
        text.Visibility = Show(text.Inlines.Count > 0);
        var credit = (TextBlock)GetTemplateChild("CreditText");
        credit.Text = Credit;
        credit.Visibility = Show(Credit.Length > 0);
        var place = (FrameworkElement)GetTemplateChild("CaptionPlace");
        place.Visibility = Show(text.Inlines.Count > 0 || Credit.Length > 0);
        // A collapsed part still has the space of the row.
        ((Grid)GetTemplateChild("Root")).SetResource(Grid.RowSpacingProperty, place.Visibility == Visibility.Visible ? "CfSpace2" : "CfSpace0");
        var isTop = CaptionPosition == CfCaptionPosition.Top;
        Grid.SetRow(place, isTop ? 0 : 1);
        Grid.SetRow((FrameworkElement)GetTemplateChild("Presenter"), isTop ? 1 : 0);

        static Visibility Show(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    }
}
