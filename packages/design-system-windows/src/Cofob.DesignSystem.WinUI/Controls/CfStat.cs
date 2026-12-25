using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.DesignSystem;

/// <summary>The direction of a trend.</summary>
public enum CfTrendDirection
{
    /// <summary>The value did not change.</summary>
    Flat,

    /// <summary>The value is higher.</summary>
    Up,

    /// <summary>The value is lower.</summary>
    Down,
}

/// <summary>One number with its label. Cf.Size sets the size of the number.</summary>
public sealed partial class CfStat : Control, ICfLook
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfStat), new(value, (target, _) => ((CfStat)target).Update()));

    /// <summary>What the number is.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    /// <summary>The number. Use CfFormat for the format of the language.</summary>
    public static readonly DependencyProperty ValueProperty = Register(nameof(Value), typeof(string), "");

    /// <summary>The unit after the number.</summary>
    public static readonly DependencyProperty UnitProperty = Register(nameof(Unit), typeof(string), "");

    /// <summary>A short text or a link under the number.</summary>
    public static readonly DependencyProperty DescriptionProperty = Register(nameof(Description), typeof(object), null);

    /// <summary>The change of the number.</summary>
    public static readonly DependencyProperty TrendProperty = Register(nameof(Trend), typeof(string), "");

    /// <summary>The direction of the change.</summary>
    public static readonly DependencyProperty TrendDirectionProperty = Register(nameof(TrendDirection), typeof(CfTrendDirection), CfTrendDirection.Flat);

    /// <summary>Success if the change is good, Danger if it is bad.</summary>
    public static readonly DependencyProperty TrendToneProperty = Register(nameof(TrendTone), typeof(CfTone), CfTone.Default);

    /// <summary>The direction in words, for assistive technology. Without it the text is in English.</summary>
    public static readonly DependencyProperty TrendLabelProperty = Register(nameof(TrendLabel), typeof(string), "");

    /// <summary>Creates the number.</summary>
    public CfStat() => DefaultStyleKey = typeof(CfStat);

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }

    /// <inheritdoc cref="ValueProperty"/>
    public string Value { get => (string)GetValue(ValueProperty); set => SetValue(ValueProperty, value); }

    /// <inheritdoc cref="UnitProperty"/>
    public string Unit { get => (string)GetValue(UnitProperty); set => SetValue(UnitProperty, value); }

    /// <inheritdoc cref="DescriptionProperty"/>
    public object? Description { get => GetValue(DescriptionProperty); set => SetValue(DescriptionProperty, value); }

    /// <inheritdoc cref="TrendProperty"/>
    public string Trend { get => (string)GetValue(TrendProperty); set => SetValue(TrendProperty, value); }

    /// <inheritdoc cref="TrendDirectionProperty"/>
    public CfTrendDirection TrendDirection { get => (CfTrendDirection)GetValue(TrendDirectionProperty); set => SetValue(TrendDirectionProperty, value); }

    /// <inheritdoc cref="TrendToneProperty"/>
    public CfTone TrendTone { get => (CfTone)GetValue(TrendToneProperty); set => SetValue(TrendToneProperty, value); }

    /// <inheritdoc cref="TrendLabelProperty"/>
    public string TrendLabel { get => (string)GetValue(TrendLabelProperty); set => SetValue(TrendLabelProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label);

    void ICfLook.UpdateLook() => Update();

    void Update()
    {
        if (GetTemplateChild("Number") is not TextBlock number) return;
        var step = Cf.GetSize(this) switch { CfSize.Xs or CfSize.Sm => "Xl", CfSize.Lg => "3xl", _ => "2xl" };
        number.SetResource(TextBlock.FontSizeProperty, $"CfFont{step}").SetResource(TextBlock.LineHeightProperty, $"CfFont{step}", size => (double)size * 1.12);
        ((Run)GetTemplateChild("NumberText")).Text = Value;
        ((Run)GetTemplateChild("UnitText")).Text = Unit.Length > 0 ? $" {Unit}" : "";
        ((Run)GetTemplateChild("UnitText")).FontSize = Math.Max(number.FontSize / 2, CfResources.Number(this, "CfFontSm"));
        ((TextBlock)GetTemplateChild("LabelText")).Text = Label;
        var meta = (FrameworkElement)GetTemplateChild("Meta");
        var trend = (Border)GetTemplateChild("TrendPill");
        trend.Visibility = Trend.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        meta.Visibility = Trend.Length > 0 || Description is not null and not "" ? Visibility.Visible : Visibility.Collapsed;
        if (Trend.Length == 0) return;
        var text = (TextBlock)GetTemplateChild("TrendText");
        var (color, surface, _) = CfTones.Colors(TrendTone);
        var neutral = TrendTone is CfTone.Default or CfTone.Muted or CfTone.Subtle;
        text.SetBrush(TextBlock.ForegroundProperty, color);
        trend.SetBrush(Border.BackgroundProperty, surface).SetBrush(Border.BorderBrushProperty, neutral || CfResources.IsHighContrast ? CfColor.Border : surface);
        var arrow = TrendDirection switch { CfTrendDirection.Up => "↑", CfTrendDirection.Down => "↓", _ => "→" };
        // The arrow has the direction of the change, also in a language from right to left.
        text.Text = $"{arrow} {Trend}{(TrendTone == CfTone.Success ? " ✓" : neutral ? "" : " !")}";
        var direction = TrendDirection switch { CfTrendDirection.Up => "Up", CfTrendDirection.Down => "Down", _ => "No change" };
        var meaning = TrendTone == CfTone.Success ? ", favorable" : TrendTone == CfTone.Danger ? ", unfavorable" : "";
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(text, $"{(TrendLabel.Length > 0 ? TrendLabel : direction + meaning)}: {Trend}");
    }
}
