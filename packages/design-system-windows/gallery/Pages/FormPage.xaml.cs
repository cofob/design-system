namespace Cofob.Gallery.Pages;

public sealed partial class FormPage : GalleryPage
{
    public FormPage() => InitializeComponent();

    /// <summary>The form of the example with a summary shows the errors from the start.</summary>
    protected override void Ready() => Join.Errors = new Dictionary<string, string>
    {
        ["Nickname"] = "Enter another nickname. This one is taken.",
        ["Plan"] = "Select a plan.",
        ["Terms"] = "Accept the terms.",
    };

    void CheckAddress(object? sender, EventArgs e) =>
        Project.Errors = Slug.Text.Contains(' ') ? new Dictionary<string, string> { ["Slug"] = "Remove the spaces." } : null;

    async void Register(object? sender, EventArgs e)
    {
        Account.IsPending = true;
        Create.Content = "Creating account";
        await Task.Delay(600);
        Account.IsPending = false;
        Create.Content = "Create account";
        Account.Errors = Email.Text == "mira@example.com"
            ? new Dictionary<string, string> { ["Email"] = "This address has an account." }
            : null;
    }
}
