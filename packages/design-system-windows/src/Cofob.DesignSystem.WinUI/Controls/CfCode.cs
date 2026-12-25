using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.DesignSystem;

/// <summary>How a person copies a code.</summary>
public enum CfCopyable
{
    /// <summary>The code has no button.</summary>
    None,

    /// <summary>With a click on the code.</summary>
    Click,

    /// <summary>With a button after the code.</summary>
    Button,

    /// <summary>With a button that is visible under the pointer and with the keyboard focus.</summary>
    Hover,
}

/// <summary>A command, a name, or a value in a text. Put it in an InlineUIContainer of a RichTextBlock.</summary>
public sealed partial class CfCode : Control
{
    static DependencyProperty Register(string name, Type type, object? value) => DependencyProperty.Register(
        name, type, typeof(CfCode), new(value, (target, _) => ((CfCode)target).Update()));

    /// <summary>The code.</summary>
    public static readonly DependencyProperty TextProperty = Register(nameof(Text), typeof(string), "");

    /// <summary>How a person copies the code.</summary>
    public static readonly DependencyProperty CopyableProperty = Register(nameof(Copyable), typeof(CfCopyable), CfCopyable.None);

    /// <summary>The text that goes to the clipboard, if it is not the code.</summary>
    public static readonly DependencyProperty CopyValueProperty = Register(nameof(CopyValue), typeof(string), null);

    /// <summary>The name of the button before a copy.</summary>
    public static readonly DependencyProperty CopyLabelProperty = Register(nameof(CopyLabel), typeof(string), "Copy");

    /// <summary>The name of the button after a copy.</summary>
    public static readonly DependencyProperty CopiedLabelProperty = Register(nameof(CopiedLabel), typeof(string), "Copied");

    /// <summary>The name of the button after a failed copy.</summary>
    public static readonly DependencyProperty CopyErrorLabelProperty = Register(nameof(CopyErrorLabel), typeof(string), "Try again");

    /// <summary>The time until the button is ready again.</summary>
    public static readonly DependencyProperty ResetAfterProperty =
        Register(nameof(ResetAfter), typeof(TimeSpan), TimeSpan.FromMilliseconds(1800));

    readonly CfClipboard clipboard;
    Button? button;

    /// <summary>Creates the code.</summary>
    public CfCode()
    {
        DefaultStyleKey = typeof(CfCode);
        clipboard = new(OnStateChanged);
        PointerEntered += (_, _) => ShowButton(true);
        PointerExited += (_, _) => ShowButton(false);
        Unloaded += (_, _) => clipboard.Reset();
        Loaded += (_, _) => AlignInText();
        SizeChanged += (_, _) => AlignInText();
    }

    /// <summary>The state changed.</summary>
    public event EventHandler<CfCopyState>? StateChanged;

    /// <inheritdoc cref="TextProperty"/>
    public string Text { get => (string)GetValue(TextProperty); set => SetValue(TextProperty, value); }

    /// <inheritdoc cref="CopyableProperty"/>
    public CfCopyable Copyable { get => (CfCopyable)GetValue(CopyableProperty); set => SetValue(CopyableProperty, value); }

    /// <inheritdoc cref="CopyValueProperty"/>
    public string? CopyValue { get => (string?)GetValue(CopyValueProperty); set => SetValue(CopyValueProperty, value); }

    /// <inheritdoc cref="CopyLabelProperty"/>
    public string CopyLabel { get => (string)GetValue(CopyLabelProperty); set => SetValue(CopyLabelProperty, value); }

    /// <inheritdoc cref="CopiedLabelProperty"/>
    public string CopiedLabel { get => (string)GetValue(CopiedLabelProperty); set => SetValue(CopiedLabelProperty, value); }

    /// <inheritdoc cref="CopyErrorLabelProperty"/>
    public string CopyErrorLabel { get => (string)GetValue(CopyErrorLabelProperty); set => SetValue(CopyErrorLabelProperty, value); }

    /// <inheritdoc cref="ResetAfterProperty"/>
    public TimeSpan ResetAfter { get => (TimeSpan)GetValue(ResetAfterProperty); set => SetValue(ResetAfterProperty, value); }

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        button = (Button)GetTemplateChild("CopyButton");
        button.Click += (_, _) => clipboard.Copy(CopyValue ?? Text, ResetAfter);
        button.GotFocus += (_, _) => ShowButton(true);
        button.LostFocus += (_, _) => ShowButton(false);
        Update();
        ShowButton(false);
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfTextPeer(this, () => Text);

    void OnStateChanged(CfCopyState state)
    {
        Update();
        ShowButton(false);
        if (state != CfCopyState.Idle) CfAnnounce.Say(this, Label, nameof(CfCode));
        StateChanged?.Invoke(this, state);
    }

    string Label => clipboard.State switch
    {
        CfCopyState.Copied => CopiedLabel,
        CfCopyState.Error => CopyErrorLabel,
        _ => CopyLabel,
    };

    /// <summary>A RichTextBlock puts the bottom of an element on the line of the text. The line of the code must be there.</summary>
    internal static void AlignInText(FrameworkElement element, TextBlock text, double top)
    {
        if (VisualTreeHelper.GetParent(element) is not RichTextBlock) return;
        element.Margin = new(0, 0, 0, Math.Round(top + text.BaselineOffset - element.ActualHeight));
    }

    void AlignInText()
    {
        if (GetTemplateChild("Code") is TextBlock code) AlignInText(this, code, code.Margin.Top);
    }

    void ShowButton(bool active)
    {
        if (button is null) return;
        var visible = Copyable != CfCopyable.Hover || active || clipboard.State != CfCopyState.Idle
            || button.FocusState == FocusState.Keyboard;
        button.Opacity = visible ? 1 : 0;
    }

    void Update()
    {
        if (button is null) return;
        VisualStateManager.GoToState(this, Copyable switch
        {
            CfCopyable.None => "Plain",
            CfCopyable.Click => "Clickable",
            _ => "WithButton",
        }, false);
        VisualStateManager.GoToState(this, clipboard.State.ToString(), false);
        ((FontIcon)GetTemplateChild("CopyIcon")).Glyph = CfCopyButton.CopyGlyph(clipboard.State);
        AutomationProperties.SetName(button, Copyable == CfCopyable.Click ? $"{Label}: {Text}" : Label);
    }
}

/// <summary>A text for assistive technology that keeps its buttons as children.</summary>
sealed partial class CfTextPeer(FrameworkElement owner, Func<string> text) : FrameworkElementAutomationPeer(owner)
{
    /// <inheritdoc/>
    protected override AutomationControlType GetAutomationControlTypeCore() => AutomationControlType.Text;

    /// <inheritdoc/>
    protected override string GetNameCore() => text();
}
