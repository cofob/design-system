using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>A short part of another message: over an answer, or over the field while a person writes one.</summary>
public sealed partial class CfMessageQuote : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfMessageQuote), new(value, (target, _) => ((CfMessageQuote)target).Update()));

    /// <summary>Who wrote the message, or another title.</summary>
    public static readonly DependencyProperty AuthorProperty = Register(nameof(Author), typeof(string), "");

    /// <summary>The start of the message. It has one line.</summary>
    public static readonly DependencyProperty TextProperty = Register(nameof(Text), typeof(string), "");

    /// <summary>A small picture before the text.</summary>
    public static readonly DependencyProperty LeadingProperty = Register(nameof(Leading), typeof(object), null);

    /// <summary>The name of the button that removes the quote.</summary>
    public static readonly DependencyProperty RemoveLabelProperty = Register(nameof(RemoveLabel), typeof(string), "Remove quote");

    EventHandler? click, remove;

    /// <summary>Creates the quote.</summary>
    public CfMessageQuote() => DefaultStyleKey = typeof(CfMessageQuote);

#pragma warning disable CS1591 // The properties have the documentation.
    public string Author { get => (string)GetValue(AuthorProperty); set => SetValue(AuthorProperty, value); }
    public string Text { get => (string)GetValue(TextProperty); set => SetValue(TextProperty, value); }
    public object? Leading { get => GetValue(LeadingProperty); set => SetValue(LeadingProperty, value); }
    public string RemoveLabel { get => (string)GetValue(RemoveLabelProperty); set => SetValue(RemoveLabelProperty, value); }
#pragma warning restore CS1591

    /// <summary>A person opens the message. Without a listener the quote is only a text.</summary>
    public event EventHandler? Click
    {
        add => Set(ref click, click + value);
        remove => Set(ref click, click - value);
    }

    /// <summary>A person removes the quote. Without a listener there is no button for it.</summary>
    public event EventHandler? RemoveRequested
    {
        add => Set(ref remove, remove + value);
        remove => Set(ref remove, remove - value);
    }

    void Set(ref EventHandler? field, EventHandler? value)
    {
        field = value;
        Update();
    }

    string FullText => string.Join(": ", ((string[])[Author, Text]).Where(text => text.Length > 0));

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        var open = (Button)GetTemplateChild("Open");
        open.Click += (_, _) => click?.Invoke(this, EventArgs.Empty);
        var hover = (UIElement)GetTemplateChild("Hover");
        open.PointerEntered += (_, _) => hover.Opacity = 0.1;
        open.PointerExited += (_, _) => hover.Opacity = 0;
        ((Button)GetTemplateChild("Remove")).Click += (_, _) => remove?.Invoke(this, EventArgs.Empty);
        Update();
    }

    void Update()
    {
        if (GetTemplateChild("AuthorText") is not TextBlock author) return;
        Write(author, Author);
        Write((TextBlock)GetTemplateChild("QuoteText"), Text);
        Show((UIElement)GetTemplateChild("LeadingFrame"), Leading is not null);
        var open = (Button)GetTemplateChild("Open");
        Show(open, click is not null);
        AutomationProperties.SetName(open, FullText);
        var button = (Button)GetTemplateChild("Remove");
        Show(button, remove is not null);
        AutomationProperties.SetName(button, RemoveLabel);
        ToolTipService.SetToolTip(button, RemoveLabel);

        static void Write(TextBlock block, string text)
        {
            block.Text = text;
            Show(block, text.Length > 0);
        }

        static void Show(UIElement element, bool isVisible) => element.Visibility = isVisible ? Visibility.Visible : Visibility.Collapsed;
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => FullText);
}
