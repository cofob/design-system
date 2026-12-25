using System.Globalization;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class RichTextEditorPage : GalleryPage
{
    public RichTextEditorPage() => InitializeComponent();

    string PlanText =>
        """
        ## Release plan

        - Write the **notes**
        - Publish the package

        See the [guide](https://example.com/guide).
        """;

    IReadOnlyList<int> Levels { get; } = new[] { 2, 3 };

    IReadOnlyList<string> Protocols { get; } = new[] { "https", "irc" };

    CfRichTextLabels German { get; } = new()
    {
        Toolbar = "Formatierung", Bold = "Fett", Italic = "Kursiv", Link = "Link",
        Url = "URL", Apply = "Anwenden", Remove = "Entfernen", Open = "Öffnen", InvalidUrl = "Gib eine gültige URL ein.",
    };

    // The value is an argument, so that x:Bind reads the HTML again after a change.
    string Html(string value) => Answer.ToHtml();

    void Send(object? sender, EventArgs args)
    {
        var length = Report.Text.Length;
        if (length < 20) ReportForm.Errors = new Dictionary<string, string> { [nameof(Report)] = "The report is too short." };
        Status.Text = length < 20 ? "" : $"Sent {length} characters";
    }

    void Reset() => Report.Value = "";

    void InsertDate() => Journal.Insert(DateTime.Today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));

    void InsertTemplate()
    {
        Issue.Insert("## Steps\n\nOpen the page.\n\n## Result\n\nThe page is empty.");
        Issue.FocusInput();
    }

    void Clear()
    {
        Issue.Value = "";
        Issue.FocusInput();
    }
}
