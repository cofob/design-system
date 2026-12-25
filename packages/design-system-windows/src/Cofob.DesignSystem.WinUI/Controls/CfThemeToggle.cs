using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>Changes the <see cref="CfTheme.ColorMode"/> of the application to the next one in the cycle.</summary>
public sealed partial class CfThemeToggle : Button
{
    static DependencyProperty Register(string name, string value) => DependencyProperty.Register(
        name, typeof(string), typeof(CfThemeToggle), new(value, (target, _) => ((CfThemeToggle)target).Update()));

    /// <summary>The label of the colors of Windows.</summary>
    public static readonly DependencyProperty SystemLabelProperty = Register(nameof(SystemLabel), "System theme");

    /// <summary>The label of the light colors.</summary>
    public static readonly DependencyProperty LightLabelProperty = Register(nameof(LightLabel), "Light theme");

    /// <summary>The label of the dark colors.</summary>
    public static readonly DependencyProperty DarkLabelProperty = Register(nameof(DarkLabel), "Dark theme");

    readonly FontIcon icon = new() { FontSize = 16 };

    /// <summary>Creates the button.</summary>
    public CfThemeToggle()
    {
        Cf.SetVariant(this, CfVariant.Secondary);
        Cf.SetStartIcon(this, icon);
        Click += (_, _) => CfTheme.Current.ColorMode = Next;
        Loaded += (_, _) =>
        {
            CfTheme.Current.ColorModeChanged += OnColorModeChanged;
            Update();
        };
        Unloaded += (_, _) => CfTheme.Current.ColorModeChanged -= OnColorModeChanged;
        Update();
    }

    /// <summary>The modes in their order. The default is System, Light, and Dark.</summary>
    public IReadOnlyList<CfColorMode> Cycle
    {
        get;
        set
        {
            if (value.Count == 0) throw new ArgumentException("The cycle needs a color mode.", nameof(value));
            field = value;
            Update();
        }
    } = (CfColorMode[])[CfColorMode.System, CfColorMode.Light, CfColorMode.Dark];

    /// <inheritdoc cref="SystemLabelProperty"/>
    public string SystemLabel { get => (string)GetValue(SystemLabelProperty); set => SetValue(SystemLabelProperty, value); }

    /// <inheritdoc cref="LightLabelProperty"/>
    public string LightLabel { get => (string)GetValue(LightLabelProperty); set => SetValue(LightLabelProperty, value); }

    /// <inheritdoc cref="DarkLabelProperty"/>
    public string DarkLabel { get => (string)GetValue(DarkLabelProperty); set => SetValue(DarkLabelProperty, value); }

    CfColorMode Next
    {
        get
        {
            var mode = CfTheme.Current.ColorMode;
            var index = Cycle.ToList().IndexOf(mode);
            if (index >= 0) return Cycle[(index + 1) % Cycle.Count];
            // A mode outside the cycle must still lead to a visible change.
            var current = ActualTheme == ElementTheme.Dark ? CfColorMode.Dark : CfColorMode.Light;
            return Cycle.FirstOrDefault(option => option != current, Cycle[0]);
        }
    }

    string Label(CfColorMode mode) => mode switch
    {
        CfColorMode.Light => LightLabel,
        CfColorMode.Dark => DarkLabel,
        _ => SystemLabel,
    };

    void OnColorModeChanged(object? sender, CfColorMode mode) => Update();

    void Update()
    {
        if (Cycle is null || icon is null) return;
        var mode = CfTheme.Current.ColorMode;
        icon.Glyph = mode switch
        {
            CfColorMode.Light => "\uE706",
            CfColorMode.Dark => "\uE708",
            _ => "\uE7F4",
        };
        Content = Label(mode);
        AutomationProperties.SetName(this, $"{Label(mode)}. Switch to {Label(Next)}.");
    }
}
