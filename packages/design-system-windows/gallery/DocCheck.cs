using System.Text.Json;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.Gallery;

/// <summary>What a page of the documentation shows. The tests compare it with docs.json.</summary>
/// <param name="Headings">The titles, such as "3 Basic" for a title of level 3.</param>
/// <param name="Texts">The other texts.</param>
/// <param name="Codes">The codes of the examples, after all of them are open.</param>
public sealed record DocCheck(string Name, string[] Headings, string[] Texts, string[] Codes, string Api)
{
    internal static async Task Save(MainWindow window, string file)
    {
        CfRing.AnimationsEnabled = false;
        var docs = Docs.Current ?? throw new InvalidOperationException("Run \"npm run docs:native\" and build the gallery again.");
        var pages = new List<DocCheck>();
        string[] names = ["Start", "Installation", "Rules", "Foundations", "Accessibility", .. docs.Components.Select(component => component.Name)];
        foreach (var name in names)
        {
            Report.Page(name);
            window.Go(name);
            await Task.Delay(150);
            // The rows of a table come in later.
            if (Shots.HasList(window.Page.Panel)) await Task.Delay(300);
            foreach (var code in Expanders(window.Page.Panel)) code.IsExpanded = true;
            await Shots.NextFrame();
            pages.Add(Read(name, window.Page.Panel));
        }
        File.WriteAllText(file, JsonSerializer.Serialize(pages, JsonSerializerOptions.Web));
    }

    static DocCheck Read(string name, StackPanel panel)
    {
        var elements = Shots.Descendants(panel).ToArray();
        var texts = elements.OfType<TextBlock>().ToLookup(text => AutomationProperties.GetHeadingLevel(text) != AutomationHeadingLevel.None);
        return new(
            name,
            [.. texts[true].Select(text => $"{(int)AutomationProperties.GetHeadingLevel(text)} {text.Text}")],
            [
                .. texts[false].Select(text => text.Text),
                .. elements.OfType<RichTextBlock>().SelectMany(text => text.Blocks.OfType<Paragraph>()).Select(text => Text(text.Inlines)),
            ],
            [.. Expanders(panel).Select(code => string.Join("\n", ((StackPanel)code.Content).Children.OfType<CfCodeBlock>().Select(part => part.Code)))],
            elements.OfType<CfCodeBlock>().FirstOrDefault(code => AutomationProperties.GetName(code) == "API")?.Code ?? "");
    }

    static IEnumerable<Expander> Expanders(StackPanel panel) => panel.Children.OfType<Example>().Select(example => example.Code).OfType<Expander>();

    static string Text(IEnumerable<Inline> inlines) =>
        string.Concat(inlines.Select(inline => inline is Run run ? run.Text : inline is Span span ? Text(span.Inlines) : ""));
}
