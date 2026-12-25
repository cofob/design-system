using Cofob.DesignSystem;

namespace Cofob.Gallery.Pages;

public sealed partial class AsciinemaPlayerPage : GalleryPage
{
    public AsciinemaPlayerPage()
    {
        InitializeComponent();
        Broken.Load = LoadRecording;
    }

    CfAsciinemaOptions Result { get; } = new() { Poster = "npt:2" };

    CfAsciinemaOptions Slow { get; } = new() { Poster = "npt:1.5", Speed = 0.5, Loops = 2 };

    CfAsciinemaOptions Bare { get; } = new() { Poster = "npt:0.5", HasControls = false };

    string Checks =>
        """
        {"version":2,"width":72,"height":9}
        [0.05,"o","\u001b[1;36mcofob design system\u001b[0m\r\n"]
        [0.25,"o","$ npm run check\r\n"]
        [0.65,"o","\u001b[32m✓\u001b[0m semantic CSS contract\r\n"]
        [1.05,"o","\u001b[32m✓\u001b[0m Native adapter\r\n"]
        [1.35,"o","\u001b[32m✓\u001b[0m React adapter\r\n"]
        [1.65,"o","\u001b[32m✓\u001b[0m Svelte adapter\r\n"]
        [2.05,"o","\r\n\u001b[1;34mAll checks passed.\u001b[0m\r\n"]
        """;

    string Tests =>
        """
        {"version":2,"width":60,"height":4}
        [0.2,"o","$ npm test\r\n"]
        [1.2,"o","214 tests passed\r\n"]
        """;

    static async Task<string> LoadRecording(CancellationToken token)
    {
        // The tests show the error at once.
        if (App.IsForPerson) await Task.Delay(1000, token);
        throw new IOException("There is no recording.");
    }

    void ShowStatus() => Status.Text = $"Player: {Broken.Status}";

    void OpenRecording()
    {
    }
}
