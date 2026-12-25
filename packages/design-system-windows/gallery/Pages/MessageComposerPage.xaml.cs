using Cofob.DesignSystem;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class MessageComposerPage : GalleryPage
{
    public MessageComposerPage()
    {
        InitializeComponent();
        ShowFiles(new CfAttachment[] { new("1", "Route.pdf", 48_200) });
    }

    static readonly CfSuggestion[] names =
    [
        new("ada", "Ada Green", "Design", "@Ada"),
        new("bo", "Bo Lind", "Support", "@Bo"),
        new("mira", "Mira Rao", "Development", "@Mira"),
    ];

    int attempts;

    public Func<string, Task<bool>> ShowSent => text =>
    {
        Sent.Text = $"Sent: {text}";
        return Task.FromResult(true);
    };

    public Func<string, Task<bool>> SendSlowly => async text =>
    {
        await Task.Delay(1000);
        if (++attempts > 1) return true;
        Reply.Error = "The message was not sent. Send it again.";
        return false;
    };

    public string Count(string text) => $"{text.Length} of 200";

    void UseTemplate(object sender, RoutedEventArgs args) => Answer.Value = "I will check it.";

    void AddSmile(object sender, RoutedEventArgs args) => Comment.InsertText("🙂");

    public IReadOnlyList<CfSuggestions> People { get; } = new CfSuggestions[]
    {
        new("@", "People", (query, _) => Task.FromResult<IReadOnlyList<CfSuggestion>>(
            names.Where(name => name.Label.StartsWith(query, StringComparison.CurrentCultureIgnoreCase)).ToArray())),
    };

    public Func<int, string> CountPeople { get; } = count => $"People: {count}";

    void AddPerson(object sender, RoutedEventArgs args) => Names.InsertText("@");

    void AddPhoto(object sender, RoutedEventArgs args)
    {
        Photos.Children.Add(new CfTag { Content = $"photo-{Photos.Children.Count + 1}.jpg" });
        PhotoMessage.AllowsEmpty = true;
        PhotoMessage.FocusInput();
    }

    public Func<string, Task<bool>> SendPhotos => text =>
    {
        Photos.Children.Clear();
        PhotoMessage.AllowsEmpty = false;
        return Task.FromResult(true);
    };

    public Func<string, Task<bool>> SendAnswer => text =>
    {
        Quoted.Header = null;
        return Task.FromResult(true);
    };

    void RemoveQuote(object? sender, EventArgs args) => Quoted.Header = null;

    void ShowFiles(IEnumerable<CfAttachment> files)
    {
        Files.Items = files.ToArray();
        FileMessage.AllowsEmpty = Files.Items.Count > 0;
        FileMessage.Header = Files.Items.Count > 0 ? Files : null;
    }

    void AddFiles(object? sender, IReadOnlyList<CfUploadFile> added) =>
        ShowFiles(Files.Items!.Concat(added.Select(file => new CfAttachment(Guid.NewGuid().ToString(), file.Name, file.Size))));

    void RemoveFile(object? sender, CfAttachment file) => ShowFiles(Files.Items!.Where(other => other != file));

    public Func<string, Task<bool>> SendFiles => text =>
    {
        ShowFiles(Array.Empty<CfAttachment>());
        return Task.FromResult(true);
    };
}
