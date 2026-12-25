using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>
/// The name of a key or of a key combination. Mod in the shortcut is the Ctrl key, as on the web. In a RichTextBlock, put
/// it into an InlineUIContainer.
/// </summary>
public sealed partial class CfKbd : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfKbd), new(value, (target, _) => ((CfKbd)target).Update()));

    /// <summary>The keys, such as <c>Esc</c>, <c>Ctrl+K</c>, or <c>mod+shift+p</c>. A sequence has spaces: <c>G N</c>.</summary>
    public static readonly DependencyProperty KeysProperty = Register(nameof(Keys), typeof(string), "");

    /// <summary>The text between the keys. Without it, it is a plus sign, or "then" in a sequence.</summary>
    public static readonly DependencyProperty SeparatorProperty = Register(nameof(Separator), typeof(string), null);

    /// <summary>The name for assistive technology, if a key is a symbol.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "");

    // Manrope does not have the symbols of keys.
    static readonly FontFamily symbols = new("Segoe UI Variable Text, Segoe UI, Segoe UI Symbol");

    /// <summary>Creates the key.</summary>
    public CfKbd()
    {
        DefaultStyleKey = typeof(CfKbd);
        RegisterPropertyChangedCallback(FontSizeProperty, (_, _) => Update());
        Loaded += (_, _) => Update();
        SizeChanged += (_, _) => Align();
    }

    /// <inheritdoc cref="KeysProperty"/>
    public string Keys { get => (string)GetValue(KeysProperty); set => SetValue(KeysProperty, value); }

    /// <inheritdoc cref="SeparatorProperty"/>
    public string? Separator { get => (string?)GetValue(SeparatorProperty); set => SetValue(SeparatorProperty, value); }

    /// <inheritdoc cref="LabelProperty"/>
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfTextPeer(this, () => Label.Length > 0 ? Label : string.Join(" ", Texts(Keys)));

    /// <summary>The names of the keys, with a separator between them.</summary>
    IEnumerable<string> Texts(string keys)
    {
        var (names, separator) = Split(keys);
        for (var index = 0; index < names.Length; index++)
        {
            if (index > 0) yield return Separator ?? separator;
            yield return names[index];
        }
    }

    /// <summary>The names of the keys of a shortcut, and the text between them.</summary>
    internal static (string[] Names, string Separator) Split(string keys)
    {
        var steps = keys.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (steps.Length > 1 && steps.All(step => step.Length == 1)) return ([.. steps.Select(Name)], "then");
        var parts = keys.Split('+', StringSplitOptions.TrimEntries);
        // The last key can be a plus sign, as in Ctrl++.
        if (parts.Length > 1 && parts[^1].Length == 0) parts = [.. parts[..^2], "+"];
        return ([.. parts.Select(Name)], "+");

        static string Name(string key) => key.ToLowerInvariant() switch
        {
            "mod" or "ctrl" => "Ctrl",
            "meta" => "Win",
            "arrowup" => "↑",
            "arrowdown" => "↓",
            "arrowleft" => "←",
            "arrowright" => "→",
            var lower => key == lower && key.Length > 0 && !key.Contains(' ') ? char.ToUpperInvariant(key[0]) + key[1..] : key,
        };
    }

    void Update()
    {
        if (GetTemplateChild("Parts") is not StackPanel parts) return;
        var font = Math.Max(FontSize * 0.8125, 11);
        parts.Spacing = font * 0.25;
        parts.Children.Clear();
        foreach (var (text, index) in Texts(Keys).Select((text, index) => (text, index)))
        {
            var label = new TextBlock { Text = text, FontSize = font, VerticalAlignment = VerticalAlignment.Center };
            // The control has the name, and a plus sign is too small for an element of its own.
            AutomationProperties.SetAccessibilityView(label, AccessibilityView.Raw);
            if (index % 2 == 1)
            {
                parts.Children.Add(label.SetBrush(TextBlock.ForegroundProperty, CfColor.TextMuted));
                continue;
            }
            label.FontWeight = Microsoft.UI.Text.FontWeights.SemiBold;
            label.HorizontalAlignment = HorizontalAlignment.Center;
            label.SetBrush(TextBlock.ForegroundProperty, CfColor.TextStrong);
            if (text.Any(letter => letter > 0x2000)) label.FontFamily = symbols;
            var key = new Border { Child = label, MinWidth = font * 1.75, BorderThickness = new(1, 1, 1, 2), Padding = new(font * 0.4, font * 0.1, font * 0.4, font * 0.1) };
            key.SetBrush(Border.BorderBrushProperty, CfColor.BorderStrong).SetBrush(Border.BackgroundProperty, CfColor.SurfaceRaised);
            parts.Children.Add(key.SetResource(Border.CornerRadiusProperty, "CfRadiusXs"));
        }
    }

    void Align()
    {
        if (GetTemplateChild("Parts") is StackPanel { Children: [Border { Child: TextBlock text } key, ..] }) CfCode.AlignInText(this, text, key.BorderThickness.Top + key.Padding.Top);
    }
}
