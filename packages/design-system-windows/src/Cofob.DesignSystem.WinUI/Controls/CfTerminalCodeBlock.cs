using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.DesignSystem;

/// <summary>A command and its output.</summary>
/// <param name="Command">The command.</param>
/// <param name="Output">The output. It can have ANSI colors and links.</param>
public sealed record CfTerminalEntry(string Command, string? Output = null);

/// <summary>Commands of a terminal and their output. Each command has a copy button.</summary>
public sealed partial class CfTerminalCodeBlock : Control
{
    static DependencyProperty Register(string name, Type type, object? value) =>
        DependencyProperty.Register(name, type, typeof(CfTerminalCodeBlock), new(value, (target, _) => ((CfTerminalCodeBlock)target).Update()));

    /// <summary>The commands.</summary>
    public static readonly DependencyProperty EntriesProperty = Register(nameof(Entries), typeof(object), null);

    /// <summary>The name of the terminal, or what the commands do.</summary>
    public static readonly DependencyProperty LabelProperty = Register(nameof(Label), typeof(string), "Terminal");

    /// <summary>The text before each command. The copied text does not have it.</summary>
    public static readonly DependencyProperty PromptProperty = Register(nameof(Prompt), typeof(string), "$");

    /// <summary>The name of an output for assistive technology. Its number follows it.</summary>
    public static readonly DependencyProperty OutputLabelProperty = Register(nameof(OutputLabel), typeof(string), "Command output");

    /// <summary>Shows the copy buttons.</summary>
    public static readonly DependencyProperty IsCopyableProperty = Register(nameof(IsCopyable), typeof(bool), true);

    /// <summary>The label of the buttons before a copy.</summary>
    public static readonly DependencyProperty CopyLabelProperty = Register(nameof(CopyLabel), typeof(string), "Copy command");

    /// <summary>The label of a button after a copy.</summary>
    public static readonly DependencyProperty CopiedLabelProperty = Register(nameof(CopiedLabel), typeof(string), "Copied");

    /// <summary>The label of a button after a failed copy.</summary>
    public static readonly DependencyProperty CopyErrorLabelProperty = Register(nameof(CopyErrorLabel), typeof(string), "Try again");

    /// <summary>The time until a button is ready again.</summary>
    public static readonly DependencyProperty ResetAfterProperty =
        Register(nameof(ResetAfter), typeof(TimeSpan), TimeSpan.FromMilliseconds(1800));

    /// <summary>Creates the block.</summary>
    public CfTerminalCodeBlock()
    {
        DefaultStyleKey = typeof(CfTerminalCodeBlock);
        ActualThemeChanged += (_, _) => Update();
        Loaded += (_, _) => Update();
    }

#pragma warning disable CS1591 // The properties have the documentation.
    public IReadOnlyList<CfTerminalEntry>? Entries { get => (IReadOnlyList<CfTerminalEntry>?)GetValue(EntriesProperty); set => SetValue(EntriesProperty, value); }
    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public string Prompt { get => (string)GetValue(PromptProperty); set => SetValue(PromptProperty, value); }
    public string OutputLabel { get => (string)GetValue(OutputLabelProperty); set => SetValue(OutputLabelProperty, value); }
    public bool IsCopyable { get => (bool)GetValue(IsCopyableProperty); set => SetValue(IsCopyableProperty, value); }
    public string CopyLabel { get => (string)GetValue(CopyLabelProperty); set => SetValue(CopyLabelProperty, value); }
    public string CopiedLabel { get => (string)GetValue(CopiedLabelProperty); set => SetValue(CopiedLabelProperty, value); }
    public string CopyErrorLabel { get => (string)GetValue(CopyErrorLabelProperty); set => SetValue(CopyErrorLabelProperty, value); }
    public TimeSpan ResetAfter { get => (TimeSpan)GetValue(ResetAfterProperty); set => SetValue(ResetAfterProperty, value); }
#pragma warning restore CS1591

    /// <inheritdoc/>
    protected override void OnApplyTemplate()
    {
        base.OnApplyTemplate();
        Update();
    }

    /// <inheritdoc/>
    protected override AutomationPeer OnCreateAutomationPeer() => new CfGroupPeer(this, () => Label);

    void Update()
    {
        if (GetTemplateChild("Entries") is not StackPanel panel) return;
        ((TextBlock)GetTemplateChild("LabelText")).Text = Label;
        panel.Children.Clear();
        var number = 0;
        foreach (var entry in Entries ?? [])
        {
            number++;
            panel.Children.Add(Command(entry.Command, number));
            if (entry.Output is { } output) panel.Children.Add(Output(output, number));
        }
    }

    Style Find(string name) => (Style)CfResources.Find(this, name);

    Grid Command(string command, int number)
    {
        var prompt = new TextBlock { Text = Prompt, Style = Find("CfTerminalPromptStyle") };
        AutomationProperties.SetAccessibilityView(prompt, AccessibilityView.Raw);
        var text = new RichTextBlock { Style = Find("CfCodeBlockTextStyle"), TextWrapping = TextWrapping.Wrap };
        var paragraph = new Paragraph();
        CfSyntax.Show(paragraph.Inlines, this, command, CfSyntax.TokenizeBash(command));
        text.Blocks.Add(paragraph);
        var row = new Grid { ColumnDefinitions = { new() { Width = GridLength.Auto }, new(), new() { Width = GridLength.Auto } } };
        row.SetResource(Grid.PaddingProperty, "CfTerminalCommandPadding").SetResource(Grid.ColumnSpacingProperty, "CfSpace2");
        Grid.SetColumn(text, 1);
        row.Children.Add(prompt);
        row.Children.Add(text);
        if (IsCopyable)
        {
            var copy = new CfCodeCopyButton { Value = command, VerticalAlignment = VerticalAlignment.Top };
            copy.SetLabels(CopyLabel, CopiedLabel, CopyErrorLabel, number, ResetAfter);
            copy.SetResource(MarginProperty, "CfTerminalCopyMargin");
            Grid.SetColumn(copy, 2);
            row.Children.Add(copy);
        }
        var tint = new Border { Opacity = 0.54 }.SetBrush(Border.BackgroundProperty, CfColor.SurfaceMuted);
        var place = new Grid { Children = { tint, row }, BorderThickness = new(0, number > 1 ? 1 : 0, 0, 0) };
        return place.SetBrush(Grid.BorderBrushProperty, CfColor.Border);
    }

    Grid Output(string output, int number)
    {
        var text = new RichTextBlock { Style = Find("CfCodeBlockTextStyle") }.SetBrush(RichTextBlock.ForegroundProperty, CfColor.TextMuted);
        CfTerminalText.Show(text, this, output);
        text.SetResource(MarginProperty, "CfTerminalOutputPadding");
        var scroller = new ScrollViewer { Style = Find("CfSideScrollStyle"), Content = text };
        AutomationProperties.SetName(scroller, $"{OutputLabel} {number}");
        CfSideScroll.Attach(scroller);
        var line = new Microsoft.UI.Xaml.Shapes.Line { X2 = 1, Stretch = Microsoft.UI.Xaml.Media.Stretch.Fill, StrokeDashArray = { 3, 3 }, StrokeThickness = 1, VerticalAlignment = VerticalAlignment.Top };
        line.SetBrush(Microsoft.UI.Xaml.Shapes.Shape.StrokeProperty, CfColor.Border);
        return new Grid { Children = { scroller, line } }.SetBrush(Panel.BackgroundProperty, CfColor.Canvas);
    }
}
