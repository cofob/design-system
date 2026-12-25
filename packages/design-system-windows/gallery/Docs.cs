using System.Text.Json;
using System.Text.Json.Serialization;

namespace Cofob.Gallery;

/// <summary>The texts of the documentation. tools/native-docs makes them and describes the format.</summary>
public sealed record Docs(
    string Title, DocSpan[] Description, string Site, DocBlock[] Installation, DocBlock[] Rules, DocBlock[] Accessibility,
    DocFoundations Foundations, DocApp[] Examples, DocGroup[] Groups)
{
    static readonly Lazy<Docs?> current = new(() =>
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Assets", "docs.json");
        return File.Exists(path) ? JsonSerializer.Deserialize<Docs>(File.ReadAllText(path), JsonSerializerOptions.Web) : null;
    });

    /// <summary>The texts, or null without docs.json.</summary>
    public static Docs? Current => current.Value;

    public IEnumerable<DocComponent> Components => Groups.SelectMany(group => group.Components);

    public DocComponent? Component(string name) => Components.FirstOrDefault(component => component.Name == name);
}

/// <summary>A part of a text: plain text, code, a link to a component, or a link to an address.</summary>
public sealed record DocSpan(string Text, bool Code = false, string? Component = null, string? Url = null);

/// <summary>A heading, a paragraph, a list, or a code.</summary>
public sealed record DocBlock(string Kind, DocSpan[]? Content = null, DocItem[]? Items = null, DocCode? Code = null);

public sealed record DocItem(DocSpan[] Content, DocItem[]? Items = null);

/// <param name="Colors">Three numbers for each colored part: its start, its end, and its color.</param>
public sealed record DocCode(string Language, string Text, int[] Colors);

public sealed record DocFoundations(DocTokens[] Colors, DocTokens[] Sizes);

public sealed record DocTokens(string Title, DocToken[] Tokens);

public sealed record DocToken(string Name, string Use = "");

public sealed record DocApp(string Id, string Title, string Description, string Url);

public sealed record DocGroup(string Title, DocComponent[] Components);

public sealed record DocComponent(
    string Name, string Slug, DocSpan[] Description, DocState[] States, DocExample[] Examples, DocSpan[]? Use = null,
    DocAlternative[]? Instead = null, string? Page = null, string? Source = null, DocCode? Api = null)
{
    [JsonIgnore]
    public DocState State => States[0];

    [JsonIgnore]
    public bool IsDone => State.State == "done";
}

public sealed record DocAlternative(string Component, DocSpan[] Content);

public sealed record DocState(string State, string[]? Names = null, DocSpan[]? Note = null, DocSpan[]? Reason = null);

public sealed record DocExample(string Title, DocCode[] Code);
