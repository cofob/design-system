namespace Cofob.Gallery.Pages;

public sealed partial class FormPage : GalleryPage
{
    public FormPage()
    {
        InitializeComponent();
        Account.Action = Register;
    }

    /// <summary>The form of the example with a summary shows the errors from the start.</summary>
    protected override void Ready() => Join.Errors = new Dictionary<string, string>
    {
        ["Nickname"] = "Enter another nickname. This one is taken.",
        ["Plan"] = "Select a plan.",
        ["Terms"] = "Accept the terms.",
    };

    void CheckAddress(object? sender, EventArgs e) =>
        Project.Errors = Slug.Text.Contains(' ') ? new Dictionary<string, string> { ["Slug"] = "Remove the spaces." } : null;

    async Task<bool> Register()
    {
        await Task.Delay(600);
        if (Email.Text != "mira@example.com") return true;
        Account.Errors = new Dictionary<string, string> { ["Email"] = "This address has an account." };
        return false;
    }
}
