using System.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.DesignSystem;

/// <summary>The text in an element, for the names of assistive technology.</summary>
static class CfPlainText
{
    public static string Of(DependencyObject element)
    {
        var text = new StringBuilder();
        Add(element);
        return text.ToString();

        void Add(DependencyObject element)
        {
            switch (element)
            {
                case TextBlock block:
                    Append(block.Text);
                    break;
                case RichTextBlock block:
                    foreach (var paragraph in block.Blocks.OfType<Paragraph>()) Append(Of(paragraph.Inlines));
                    break;
                case CfKbd key:
                    Append(key.Label.Length > 0 ? key.Label : key.Keys);
                    break;
                case CfCode code:
                    Append(code.Text);
                    break;
                case Panel panel:
                    foreach (var child in panel.Children) Add(child);
                    break;
                case Border { Child: { } child }:
                    Add(child);
                    break;
                case ContentControl { Content: string content }:
                    Append(content);
                    break;
                case ContentControl { Content: DependencyObject content }:
                    Add(content);
                    break;
            }
        }

        void Append(string part)
        {
            if (part.Length == 0) return;
            if (text.Length > 0) text.Append(' ');
            text.Append(part);
        }
    }

    public static string Of(IEnumerable<Inline> inlines) => string.Concat(inlines.Select(inline => inline switch
    {
        Run run => run.Text,
        Span span => Of(span.Inlines),
        LineBreak => " ",
        InlineUIContainer { Child: { } child } => Of(child) is { Length: > 0 } text ? text : Microsoft.UI.Xaml.Automation.AutomationProperties.GetName(child),
        _ => "",
    }));
}
