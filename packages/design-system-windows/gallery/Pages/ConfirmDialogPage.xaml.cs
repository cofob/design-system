using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ConfirmDialogPage : GalleryPage
{
    public ConfirmDialogPage() => InitializeComponent();

    public override Action[] Popups() => [() => Publish(this, null), () => Delete(this, null), Fail];

    async void Publish(object sender, RoutedEventArgs? args) =>
        await new CfConfirmDialog { Title = "Publish this post?", PrimaryButtonText = "Publish" }.AskAsync((FrameworkElement)sender);

    async void Delete(object sender, RoutedEventArgs? args) => await new CfConfirmDialog
    {
        Title = "Delete this project?",
        Description = "You cannot undo this action.",
        Tone = CfTone.Danger,
        PrimaryButtonText = "Delete project",
        CloseButtonText = "Keep project",
    }.AskAsync((FrameworkElement)sender);

    async void Restart(object sender, RoutedEventArgs args) => await new CfConfirmDialog
    {
        Title = "Restart the server?",
        PrimaryButtonText = "Restart",
        Action = () => Task.Delay(1500),
    }.AskAsync((FrameworkElement)sender);

    static CfConfirmDialog TransferDialog() => new()
    {
        Title = "Transfer this project?",
        PrimaryButtonText = "Transfer",
        Action = () => throw new InvalidOperationException("The new owner has no account."),
        FormatError = error => error.Message,
    };

    async void Transfer(object sender, RoutedEventArgs args) => await TransferDialog().AskAsync((FrameworkElement)sender);

    async void Remove(object sender, RoutedEventArgs args) => await new CfConfirmDialog
    {
        Title = "Remove Mira?",
        Content = "Mira loses access to 3 projects.",
        Tone = CfTone.Danger,
        PrimaryButtonText = "Remove",
    }.AskAsync((FrameworkElement)sender);

    async void Discard(object sender, RoutedEventArgs args)
    {
        var dialog = new CfConfirmDialog { Title = "Discard the draft?", Tone = CfTone.Danger, PrimaryButtonText = "Discard" };
        if (await dialog.AskAsync((FrameworkElement)sender)) Status.Text = "Draft discarded";
    }

    async void Clear(object sender, RoutedEventArgs args) =>
        await new CfConfirmDialog { Title = "Clear 3 alerts?", PrimaryButtonText = "Clear" }.AskAsync((FrameworkElement)sender);

    /// <summary>The picture shows the dialog after the action failed.</summary>
    void Fail()
    {
        var dialog = TransferDialog();
        dialog.Opened += (_, _) => Press(dialog, "PrimaryButton");
        _ = dialog.AskAsync(this);
    }
}
