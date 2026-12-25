using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class TerminalCodeBlockPage : GalleryPage
{
    public TerminalCodeBlockPage() => InitializeComponent();

    public IReadOnlyList<CfTerminalEntry> Install { get; } = new CfTerminalEntry[] { new("npm ci", "added 214 packages in 6s") };

    public IReadOnlyList<CfTerminalEntry> Build { get; } = new CfTerminalEntry[]
    {
        new("git switch main"),
        new("git pull", "Already up to date."),
        new("npm run build -- --mode \"production\"", "42 pages built"),
    };

    public IReadOnlyList<CfTerminalEntry> Test { get; } = new CfTerminalEntry[]
    {
        new("npm test", string.Join('\n',
            "\e[32m✓\e[0m 212 passed",
            "\e[1;31m✗ 2 failed\e[0m",
            "\e]8;;https://example.com/report\aOpen the report\e]8;;\a")),
    };

    public IReadOnlyList<CfTerminalEntry> Version { get; } = new CfTerminalEntry[] { new("node --version", "v24.11.0") };

    public IReadOnlyList<CfTerminalEntry> Log { get; } = new CfTerminalEntry[] { new("npm run build", "42 pages built") };

    public IReadOnlyList<CfTerminalEntry> Disk { get; } = new CfTerminalEntry[] { new("df -h /", "/dev/sda1  40G  12G  26G  32% /") };
}
