using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class CodeBlockPage : GalleryPage
{
    public CodeBlockPage() => InitializeComponent();

    public IReadOnlyList<CfCodeFile> Files { get; } = new[]
    {
        new CfCodeFile("relay.yaml", "server:\n  port: 8080", HighlightLines: "2"),
        new CfCodeFile("compose.yaml", "services:\n  relay:\n    ports: [\"8080:8080\"]"),
    };

    public CfCodeHighlighter Bash { get; } = (code, language) => language == "bash" ? CfSyntax.TokenizeBash(code) : null;
}
