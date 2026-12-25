using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>Copies a text and shows the result. It has the variants and sizes of a Button.</summary>
public sealed partial class CfCopyButton : Button
{
    static DependencyProperty Register(string name, Type type, object? value) => DependencyProperty.Register(
        name, type, typeof(CfCopyButton), new(value, (target, _) => ((CfCopyButton)target).Update()));

    /// <summary>The text that goes to the clipboard.</summary>
    public static readonly DependencyProperty ValueProperty = Register(nameof(Value), typeof(string), "");

    /// <summary>The label before a copy.</summary>
    public static readonly DependencyProperty CopyLabelProperty = Register(nameof(CopyLabel), typeof(string), "Copy");

    /// <summary>The label after a copy.</summary>
    public static readonly DependencyProperty CopiedLabelProperty = Register(nameof(CopiedLabel), typeof(string), "Copied");

    /// <summary>The label after a failed copy.</summary>
    public static readonly DependencyProperty CopyErrorLabelProperty = Register(nameof(CopyErrorLabel), typeof(string), "Try again");

    /// <summary>The message for assistive technology after a copy.</summary>
    public static readonly DependencyProperty CopiedMessageProperty =
        Register(nameof(CopiedMessage), typeof(string), "Copied to clipboard.");

    /// <summary>The message for assistive technology after a failed copy.</summary>
    public static readonly DependencyProperty CopyErrorMessageProperty =
        Register(nameof(CopyErrorMessage), typeof(string), "Could not copy to clipboard.");

    /// <summary>The time until the button shows CopyLabel again.</summary>
    public static readonly DependencyProperty ResetAfterProperty =
        Register(nameof(ResetAfter), typeof(TimeSpan), TimeSpan.FromMilliseconds(1800));

    readonly CfClipboard clipboard;
    readonly FontIcon icon = new() { FontSize = 16 };

    /// <summary>Creates the button.</summary>
    public CfCopyButton()
    {
        clipboard = new(OnStateChanged);
        Cf.SetVariant(this, CfVariant.Secondary);
        Click += (_, _) => clipboard.Copy(Value, ResetAfter);
        Unloaded += (_, _) => clipboard.Reset();
        RegisterPropertyChangedCallback(Cf.IsIconOnlyProperty, (_, _) => Update());
        Update();
    }

    /// <summary>The state changed.</summary>
    public event EventHandler<CfCopyState>? StateChanged;

    /// <summary>The result of the last copy.</summary>
    public CfCopyState State => clipboard.State;

    /// <inheritdoc cref="ValueProperty"/>
    public string Value { get => (string)GetValue(ValueProperty); set => SetValue(ValueProperty, value); }

    /// <inheritdoc cref="CopyLabelProperty"/>
    public string CopyLabel { get => (string)GetValue(CopyLabelProperty); set => SetValue(CopyLabelProperty, value); }

    /// <inheritdoc cref="CopiedLabelProperty"/>
    public string CopiedLabel { get => (string)GetValue(CopiedLabelProperty); set => SetValue(CopiedLabelProperty, value); }

    /// <inheritdoc cref="CopyErrorLabelProperty"/>
    public string CopyErrorLabel { get => (string)GetValue(CopyErrorLabelProperty); set => SetValue(CopyErrorLabelProperty, value); }

    /// <inheritdoc cref="CopiedMessageProperty"/>
    public string CopiedMessage { get => (string)GetValue(CopiedMessageProperty); set => SetValue(CopiedMessageProperty, value); }

    /// <inheritdoc cref="CopyErrorMessageProperty"/>
    public string CopyErrorMessage { get => (string)GetValue(CopyErrorMessageProperty); set => SetValue(CopyErrorMessageProperty, value); }

    /// <inheritdoc cref="ResetAfterProperty"/>
    public TimeSpan ResetAfter { get => (TimeSpan)GetValue(ResetAfterProperty); set => SetValue(ResetAfterProperty, value); }

    void OnStateChanged(CfCopyState state)
    {
        Update();
        CfAnnounce.Say(this, state switch
        {
            CfCopyState.Copied => CopiedMessage,
            CfCopyState.Error => CopyErrorMessage,
            _ => "",
        }, nameof(CfCopyButton));
        StateChanged?.Invoke(this, state);
    }

    void Update()
    {
        // The property callbacks of a style can come before the constructor is over.
        if (clipboard is null) return;
        var label = State switch
        {
            CfCopyState.Copied => CopiedLabel,
            CfCopyState.Error => CopyErrorLabel,
            _ => CopyLabel,
        };
        icon.Glyph = CopyGlyph(State);
        AutomationProperties.SetName(this, label);
        if (Cf.GetIsIconOnly(this))
        {
            Cf.SetStartIcon(this, null);
            Content = icon;
        }
        else
        {
            Content = label;
            Cf.SetStartIcon(this, icon);
        }
        if (State != CfCopyState.Idle && Cf.GetVariant(this) is CfVariant.Secondary or CfVariant.Ghost)
        {
            var copied = State == CfCopyState.Copied;
            this.SetBrush(ForegroundProperty, copied ? CfColor.Success : CfColor.Danger);
            this.SetBrush(BorderBrushProperty, copied ? CfColor.SuccessBorder : CfColor.DangerBorder);
        }
        else
        {
            this.ClearResource(ForegroundProperty);
            this.ClearResource(BorderBrushProperty);
        }
    }

    /// <summary>Two pages, a check mark, or a warning.</summary>
    internal static string CopyGlyph(CfCopyState state) => state switch
    {
        CfCopyState.Copied => "\uE73E",
        CfCopyState.Error => "\uE783",
        _ => "\uE8C8",
    };
}
