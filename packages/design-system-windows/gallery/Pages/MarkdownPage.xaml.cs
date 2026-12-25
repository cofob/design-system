using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Documents;

namespace Cofob.Gallery.Pages;

public sealed partial class MarkdownPage : GalleryPage
{
    public MarkdownPage() => InitializeComponent();

    public string BasicText => """
        Install the package, then import the **styles** once.

        Read the [setup guide](https://design.cofob.dev/) for `npm` and _pnpm_.
        """;

    public string SyntaxText => """
        ## Release notes

        Text can be **strong**, _emphasized_, ~~removed~~, or `code`.
        A bare address becomes a link: https://design.cofob.dev

        1. Build the site.
        2. Publish it:
           - to staging
           - to production

        ---

        The cache lives for one day.[^cache]

        > Check the preview before you publish.

        [^cache]: Files with a hash in the name live for a year.
        """;

    public string TableText => """
        | Service | Status     | Latency |
        | :------ | :--------- | ------: |
        | API     | Healthy    |   42 ms |
        | Search  | `degraded` |  310 ms |
        """;

    public string TasksText => """
        - [x] Write the tests
        - [x] Update the changelog
        - [ ] Publish the packages
          - [ ] npm
          - [ ] GitHub Packages
        """;

    public string CodeText => """
        ~~~js
        const theme = "dark";
        applyTheme(theme);
        ~~~
        """;

    public string CodeTitleText => """
        ~~~js title="theme.js" {2}
        const theme = "dark";
        applyTheme(theme);
        ~~~
        """;

    public string PlainCodeText => """
        ~~~js
        applyTheme("system");
        ~~~
        """;

    public string HighlightingText => """
        ~~~bash
        npm install @cofob/design-system-markdown --save
        ~~~
        """;

    public string CustomText => """
        Restart the server after the update.

        > The restart takes about one minute.

        See the [status page](/status).
        """;

    public string FeaturesText => """
        # Not a table

        | a | b |
        | - | - |

        ~~Not removed~~ and www.example.com is not a link.

        - [x] Not a task[^1]

        ![Smiling fox](https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp)
        """;

    public string GuideText => """
        ## Install

        Add the package.

        ### Requirements

        .NET 11 or later.

        ## Configure

        Set the theme. See [Install](#install).
        """;

    public string HeadingIdsText => """
        ### Backups

        Link to this section with [#backups](#backups).
        """;

    public string UntrustedText => """
        <img src=x onerror=alert(1)> **Hello!**

        [This](javascript:alert(1)) is not a link, but [this](https://example.com) is.
        """;

    public string InlineText => """
        Fix the **crash** in `parse()` with empty lists
        """;

    public string LineBreaksText => """
        Kind regards,
        Alex
        """;

    public string LinksText => """
        See [Theming](wiki:Theming), the [source](https://github.com/cofob/design-system), or the [channel](irc://irc.example/design).
        """;

    public string ImagesText => """
        ![Smiling fox](fox.png "Fox")

        A ![small fox](fox.png) stands in the text.
        """;

    public string AnswerText => """
        ### Answer

        The build has **two** steps:

        1. Compile the packages.
        2. Build the site.

        ~~~bash
        npm run build
        npm run build:site
        ~~~
        """;

    public string TranslatedText => """
        - [x] Fertig

        ~~~js
        start();
        ~~~
        """;

    public CfCodeHighlighter Bash { get; } = (code, language) => language == "bash" ? CfSyntax.TokenizeBash(code) : null;

    public CfMarkdownComponents Components { get; } = new()
    {
        Quote = children =>
        {
            var content = new StackPanel();
            Cf.SetGap(content, CfGap.Sm);
            foreach (var child in children) content.Children.Add(child);
            return new InfoBar { Content = content, IsClosable = false, IsOpen = true, Severity = InfoBarSeverity.Warning };
        },
        Link = link => link.UnderlineStyle = UnderlineStyle.None,
    };

    public Action<string> OpenPage { get; } = address => { };

    public Func<string, string?> WikiPage { get; } = address => address.StartsWith("wiki:") ? $"/wiki/{address[5..]}" : address;

    public Func<string, string?> Asset { get; } = address => $"ms-appx:///Assets/{address}";

    public IReadOnlyList<string> Https { get; } = new[] { "https" };

    public IReadOnlyList<string> Protocols { get; } = new[] { "https", "irc" };

    public IReadOnlyList<string> Package { get; } = new[] { "ms-appx" };

    public CfMarkdownLabels German { get; } = new()
    {
        Copy = "Kopieren",
        Copied = "Kopiert",
        CopyError = "Noch einmal",
        Code = "Code",
        TaskDone = "Erledigt",
        TaskOpen = "Offen",
    };

    protected override void Ready()
    {
        Contents.Items.Clear();
        foreach (var heading in Guide.Headings) Contents.Items.Add(new() { Label = heading.Text, Target = heading.Target });
        Contents.Refresh();
    }

    void Stream(object sender, RoutedEventArgs args)
    {
        var length = 0;
        var timer = DispatcherQueue.CreateTimer();
        timer.Interval = TimeSpan.FromMilliseconds(30);
        timer.Tick += (_, _) =>
        {
            length = Math.Min(length + 3, AnswerText.Length);
            Answer.Source = AnswerText[..length];
            if (length == AnswerText.Length) timer.Stop();
        };
        timer.Start();
    }
}
