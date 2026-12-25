using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Cofob.Gallery;

/// <summary>The pages of the documentation, and the texts around the examples of a component.</summary>
sealed class DocPages(Docs docs, Action<string> open)
{
    const string Missing = "Not available on Windows";

    readonly DocElements elements = new(open);

    /// <summary>The pages that are not for one component.</summary>
    public string[] Names => ["Start", "Installation", "Rules", "Foundations", "Accessibility", .. docs.Examples.Length > 0 ? (string[])["Examples"] : []];

    /// <summary>The page of a component or of the documentation.</summary>
    public GalleryPage Create(string name)
    {
        if (docs.Component(name) is { } component) return Component(component);
        return name switch
        {
            "Start" => Page(docs.Title, [.. Start()]),
            "Installation" => Page(name, elements.Prose(docs.Installation)),
            "Rules" => Page(name, elements.Prose(docs.Rules)),
            "Foundations" => new FoundationsPage(docs.Foundations),
            "Accessibility" => Page(name, elements.Prose(docs.Accessibility)),
            "Examples" => Page(name, [.. docs.Examples.Select(Example)]),
            _ => throw new ArgumentException($"There is no page {name}."),
        };
    }

    static GalleryPage Page(string title, params UIElement[] parts)
    {
        var page = new GalleryPage();
        page.Panel.Children.Add(DocElements.Heading(title, 1, CfHeadingSize.Xl));
        foreach (var part in parts) page.Panel.Children.Add(part);
        return page;
    }

    IEnumerable<UIElement> Start()
    {
        yield return elements.Text(docs.Description);
        foreach (var group in docs.Groups) yield return Links(group.Title, group.Components.Where(component => component.IsDone));
        yield return Links(Missing, docs.Components.Where(component => !component.IsDone));

        StackPanel Links(string title, IEnumerable<DocComponent> components)
        {
            var links = new CfInline { Gap = CfGap.Md };
            foreach (var component in components) links.Children.Add(elements.Link(component.Name));
            return DocElements.Section(title, links);
        }
    }

    static StackPanel Example(DocApp app) => DocElements.Section(app.Title, new StackPanel
    {
        Gap = CfGap.Xs,
        Children =
        {
            new TextBlock { Text = app.Description, TextWrapping = TextWrapping.Wrap },
            DocElements.External("Source code", app.Url),
        },
    });

    GalleryPage Component(DocComponent component)
    {
        if (!component.IsDone) return Page(component.Name, Introduction(component), Links(component));
        var page = GalleryPage.CreatePage(component.Page ?? component.Name);
        var parts = page.Panel.Children;
        foreach (var example in parts.OfType<Example>())
        {
            example.IsInDocumentation = true;
            if (component.Examples.FirstOrDefault(own => own.Title == example.Title) is { } found) example.Code = Code(found);
        }
        parts.Insert(0, DocElements.Heading(component.Name, 1, CfHeadingSize.Xl));
        parts.Insert(1, Introduction(component));
        parts.Insert(2, DocElements.Heading("Examples", 2, CfHeadingSize.Md));
        if (component.Api is { } api)
        {
            var code = DocElements.Code(api);
            AutomationProperties.SetName(code, "API");
            parts.Add(DocElements.Section("API", code));
        }
        parts.Add(Links(component));
        return page;
    }

    /// <summary>The texts above the examples.</summary>
    CfProse Introduction(DocComponent component)
    {
        var state = component.State;
        var prose = new CfProse { Size = CfProseSize.Full };
        prose.Children.Add(elements.Text(component.Description));
        if (state.State == "none")
        {
            prose.Children.Add(elements.Text(state.Reason ?? [], $"{Missing}. "));
            return prose;
        }
        if (state.State == "planned") prose.Children.Add(elements.Text([], "Not in the package yet."));
        if (component.Use is { } use) prose.Children.Add(elements.Text(use));
        if (component.Instead is { Length: > 0 } others)
        {
            prose.Children.Add(elements.Text([new("Instead, use:")]));
            prose.Children.Add(elements.List(others.Select(other => new DocItem([new(other.Component, Component: other.Component), new(" for "), .. other.Content]))));
        }
        if (state.Note is { } note) prose.Children.Add(elements.Text(note));
        var names = (state.Names ?? []).Where(name => name != component.Name).ToArray();
        if (names.Length > 0)
        {
            var list = names.SelectMany((name, index) => index > 0 ? (DocSpan[])[new(", "), new(name, true)] : [new(name, true)]);
            prose.Children.Add(elements.Text([new("Name in the package: "), .. list]));
        }
        return prose;
    }

    CfInline Links(DocComponent component)
    {
        var links = new CfInline { Gap = CfGap.Md };
        links.Children.Add(DocElements.External("Page on the site", $"{docs.Site}/components/{component.Slug}/"));
        if (component.Source is { } source) links.Children.Add(DocElements.External("Source code of the examples", source));
        return links;
    }

    /// <summary>The code comes when it opens, so a page with many examples is there at once.</summary>
    static Expander Code(DocExample example)
    {
        var code = new Expander { Header = "Code", BorderThickness = new(0) };
        code.Expanding += (_, _) =>
        {
            if (code.Content is not null) return;
            var parts = new StackPanel { Gap = CfGap.Sm };
            foreach (var part in example.Code) parts.Children.Add(DocElements.Code(part));
            code.Content = parts;
        };
        return code;
    }
}

/// <summary>The tokens with their values from the package.</summary>
sealed partial class FoundationsPage : GalleryPage
{
    sealed record Row(string Name, string Value, object? Example);

    readonly DocFoundations foundations;

    public FoundationsPage(DocFoundations foundations)
    {
        this.foundations = foundations;
        ActualThemeChanged += (_, _) => Fill();
    }

    protected override void Ready() => Fill();

    void Fill()
    {
        Panel.Children.Clear();
        Panel.Children.Add(DocElements.Heading("Foundations", 1, CfHeadingSize.Xl));
        foreach (var group in foundations.Colors) Panel.Children.Add(Table(group, "Use", Color));
        foreach (var group in foundations.Sizes) Panel.Children.Add(Table(group, "Example", Size));
    }

    static StackPanel Table(DocTokens group, string last, Func<DocToken, Row> read) => DocElements.Section(group.Title, Label(new CfTable
    {
        IsStriped = false,
        ItemsSource = group.Tokens.Select(read).ToArray(),
        Columns =
        {
            new() { Header = "Token", IsRowHeader = true, Width = new(220), Cell = row => new CfCode { Text = ((Row)row).Name } },
            new()
            {
                Header = "Value", Width = new(140),
                Cell = row => ((Row)row).Value is var value && value.StartsWith('#') ? new CfSwatch { Colors = value, Content = value } : value,
            },
            new() { Header = last, Cell = row => ((Row)row).Example is Func<UIElement> create ? create() : ((Row)row).Example },
        },
    }, group.Title));

    static CfTable Label(CfTable table, string name)
    {
        AutomationProperties.SetName(table, name);
        return table;
    }

    Row Color(DocToken token)
    {
        var color = ((SolidColorBrush)CfResources.Find(this, $"Cf{token.Name}Brush")).Color;
        var alpha = color.A == 255 ? "" : $"{color.A:x2}";
        return new(token.Name, $"#{alpha}{color.R:x2}{color.G:x2}{color.B:x2}", token.Use);
    }

    Row Size(DocToken token)
    {
        var resource = CfResources.Find(this, $"Cf{token.Name}");
        var value = resource is CornerRadius radius ? radius.TopLeft : (double)resource;
        var text = value.ToString(CultureInfo.InvariantCulture);
        if (token.Name.StartsWith("LineHeight")) return new(token.Name, text, null);
        return new(token.Name, $"{text} px", () => Sample(token.Name, value));
    }

    static UIElement Sample(string name, double value)
    {
        if (name.StartsWith("Font")) return Hide(new TextBlock { Text = "Ag", FontSize = value });
        var shape = name.StartsWith("Radius")
            ? new Border { Width = 40, Height = 40, CornerRadius = new(Math.Min(value, 20)) }
            : new Border { Width = value, Height = 8 };
        shape.HorizontalAlignment = HorizontalAlignment.Left;
        return Hide(shape.SetBrush(Border.BackgroundProperty, CfColor.Accent));
    }

    static UIElement Hide(UIElement element)
    {
        AutomationProperties.SetAccessibilityView(element, AccessibilityView.Raw);
        return element;
    }
}
