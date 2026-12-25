using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

public static partial class Cf
{
    /// <summary>
    /// The number of lines of a TextBox. It makes the TextBox a text area that is not smaller than the size of the
    /// density.
    /// </summary>
    public static readonly DependencyProperty RowsProperty = Register("Rows", typeof(int), 0, (target, _) => ApplyRows(target));

    /// <summary>The text area grows with the text from Rows to this number of lines.</summary>
    public static readonly DependencyProperty MaxRowsProperty = Register("MaxRows", typeof(int), 0, (target, _) => ApplyRows(target));

    /// <summary>The name of the button that shows the text of a PasswordBox.</summary>
    public static readonly DependencyProperty RevealLabelProperty = Register("RevealLabel", typeof(string), "Show password");

    /// <summary>Shows the value of a Slider at the end of its Header.</summary>
    public static readonly DependencyProperty ShowValueProperty = Register("ShowValue", typeof(bool), true);

    /// <summary>The format of the value of a Slider, such as <c>0'%'</c>.</summary>
    public static readonly DependencyProperty ValueFormatProperty = Register("ValueFormat", typeof(string), "");

    /// <summary>
    /// The value of a NumberBox changes if a person drags the Header or the leading content to a side. Shift is faster.
    /// </summary>
    public static readonly DependencyProperty IsScrubEnabledProperty = Register("IsScrubEnabled", typeof(bool), false, OnScrubChanged);

    /// <summary>
    /// The largest number of decimals of a NumberBox. It rounds the Value too, also numbers from XAML, which reads 0.1 as
    /// 0.10000000149. Without it the NumberBox keeps each number.
    /// </summary>
    public static readonly DependencyProperty MaxFractionDigitsProperty = Register("MaxFractionDigits", typeof(int), -1, OnDigitsChanged);

#pragma warning disable CS1591 // The properties have the documentation.
    public static int GetRows(TextBox element) => (int)element.GetValue(RowsProperty);
    public static void SetRows(TextBox element, int value) => element.SetValue(RowsProperty, value);
    public static int GetMaxRows(TextBox element) => (int)element.GetValue(MaxRowsProperty);
    public static void SetMaxRows(TextBox element, int value) => element.SetValue(MaxRowsProperty, value);
    public static string GetRevealLabel(PasswordBox element) => (string)element.GetValue(RevealLabelProperty);
    public static void SetRevealLabel(PasswordBox element, string value) => element.SetValue(RevealLabelProperty, value);
    public static bool GetShowValue(Slider element) => (bool)element.GetValue(ShowValueProperty);
    public static void SetShowValue(Slider element, bool value) => element.SetValue(ShowValueProperty, value);
    public static string GetValueFormat(Slider element) => (string)element.GetValue(ValueFormatProperty);
    public static void SetValueFormat(Slider element, string value) => element.SetValue(ValueFormatProperty, value);
    public static bool GetIsScrubEnabled(NumberBox element) => (bool)element.GetValue(IsScrubEnabledProperty);
    public static void SetIsScrubEnabled(NumberBox element, bool value) => element.SetValue(IsScrubEnabledProperty, value);
    public static int GetMaxFractionDigits(NumberBox element) => (int)element.GetValue(MaxFractionDigitsProperty);
    public static void SetMaxFractionDigits(NumberBox element, int value) => element.SetValue(MaxFractionDigitsProperty, value);
#pragma warning restore CS1591

    static void OnDigitsChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not NumberBox box) return;
        box.ValueChanged -= RoundValue;
        box.Loaded -= RoundNumbers;
        var digits = (int)args.NewValue;
        if (digits < 0) return;
        box.NumberFormatter = new Windows.Globalization.NumberFormatting.DecimalFormatter
        {
            FractionDigits = 0,
            IsGrouped = false,
            NumberRounder = new Windows.Globalization.NumberFormatting.IncrementNumberRounder { Increment = Math.Pow(10, -digits) },
        };
        box.ValueChanged += RoundValue;
        box.Loaded += RoundNumbers;
        RoundNumbers(box, null!);

        static double Round(NumberBox box, double value) => double.IsNaN(value) ? value : Math.Round(value, Math.Clamp(GetMaxFractionDigits(box), 0, 15));

        static void RoundValue(NumberBox box, NumberBoxValueChangedEventArgs args)
        {
            var value = Round(box, box.Value);
            if (!value.Equals(box.Value)) box.Value = value;
        }

        static void RoundNumbers(object sender, RoutedEventArgs args)
        {
            var box = (NumberBox)sender;
            box.Value = Round(box, box.Value);
            // A step can have more decimals than the value on purpose, so only the error of XAML goes.
            box.SmallChange = Math.Round(box.SmallChange, 6);
        }
    }


    static void ApplyRows(DependencyObject target)
    {
        if (target is not TextBox text || GetRows(text) == 0) return;
        text.AcceptsReturn = true;
        text.TextWrapping = TextWrapping.Wrap;
        text.VerticalContentAlignment = VerticalAlignment.Top;
        ScrollViewer.SetVerticalScrollBarVisibility(text, ScrollBarVisibility.Auto);
        CfTemplate.SetIsTall(text, true);
        var size = GetSize(text) is CfSize.Xs ? CfSize.Sm : GetSize(text);
        var grows = GetMaxRows(text) > 0;
        double Height(object line, int rows)
        {
            var padding = (Thickness)CfResources.Find(text, $"CfTextareaPadding{size}");
            var height = rows * (double)line + padding.Top + padding.Bottom + 2;
            return grows ? height : Math.Max(height, CfResources.Number(text, $"CfTextareaHeight{size}"));
        }
        text.SetResource(Control.PaddingProperty, $"CfTextareaPadding{size}");
        text.SetResource(FrameworkElement.MinHeightProperty, $"CfLine{size}", line => Height(line, GetRows(text)));
        text.SetResource(CfTemplate.TextMaxHeightProperty, $"CfLine{size}", line => Height(line, grows ? GetMaxRows(text) : GetRows(text)) - 2);
    }

    static void OnScrubChanged(DependencyObject target, DependencyPropertyChangedEventArgs args)
    {
        if (target is not NumberBox box || !(bool)args.NewValue) return;
        // A second registration would change the value two times.
        box.Loaded -= FindFrame;
        box.Loaded += FindFrame;

        static void FindFrame(object sender, RoutedEventArgs args)
        {
            if (CfField.Find<CfFieldFrame>((NumberBox)sender) is not { } frame) return;
            var steps = 0d;
            frame.Scrubbed -= Scrub;
            frame.Scrubbed += Scrub;

            void Scrub(double distance)
            {
                var box = (NumberBox)sender;
                steps += distance / 4;
                var whole = Math.Truncate(steps);
                if (whole == 0) return;
                steps -= whole;
                var step = box.SmallChange > 0 ? box.SmallChange : 1;
                var value = double.IsNaN(box.Value) ? Math.Clamp(0, box.Minimum, box.Maximum) : box.Value;
                box.Value = Math.Clamp(Math.Round(value + whole * step, 10), box.Minimum, box.Maximum);
            }
        }
    }
}
