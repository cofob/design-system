using System.Runtime.InteropServices;
using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Windows.ApplicationModel.DataTransfer;

namespace Cofob.Admin.UI;

/// <summary>What the pages share: the state, the place in the app, the messages, and the open dialog.</summary>
sealed class Session(Store store, IClock clock, Navigator navigator, CfToasts toasts)
{
    (ContentDialog Dialog, Task Shown)? open;

    public Store Store => store;

    public IClock Clock => clock;

    public Navigator Navigator => navigator;

    public CfToasts Toasts => toasts;

    /// <summary>The element that opens the dialogs.</summary>
    public FrameworkElement Root { get; set; } = null!;

    public bool HasDialog => open is not null;

    /// <summary>A window shows one dialog at a time. A new one closes the last one.</summary>
    public async Task<ContentDialogResult> Show(ContentDialog dialog)
    {
        if (open is { } last)
        {
            last.Dialog.Hide();
            await last.Shown;
        }
        var shown = dialog.ShowAsync(Root);
        open = (dialog, shown);
        try
        {
            return await shown;
        }
        finally
        {
            if (open?.Dialog == dialog) open = null;
        }
    }

    /// <summary>Asks before an action.</summary>
    public async Task<bool> Ask(string title, string description, string button, CfTone tone = CfTone.Default, string cancel = "Cancel")
    {
        var dialog = new CfConfirmDialog { Title = title, Description = description, PrimaryButtonText = button, CloseButtonText = cancel };
        dialog.Tone = tone;
        return await Show(dialog) == ContentDialogResult.Primary;
    }

    /// <summary>
    /// A dialog with fields. It stays open while the values are on their way, and shows the error of the server at its fields or
    /// over them.
    /// </summary>
    public async Task ShowForm(ContentDialog dialog, string button, string failure, CfForm form, Func<Task> send)
    {
        var alert = new InfoBar { Title = failure, Severity = InfoBarSeverity.Error, IsClosable = false, Visibility = Visibility.Collapsed };
        form.Children.Insert(0, alert);
        form.Action = async () =>
        {
            try
            {
                await send();
                return true;
            }
            catch (ApiError error)
            {
                form.Errors = error.Fields?.ToDictionary();
                alert.Message = error.Message;
                alert.IsOpen = true;
                alert.Visibility = Visibility.Visible;
                return false;
            }
        };
        (dialog.Content, dialog.PrimaryButtonText, dialog.CloseButtonText) = (form, button, "Cancel");
        CfForm.SetIsSubmit(dialog, true);
        await Show(dialog);
    }

    public void Copy(string text)
    {
        try
        {
            var data = new DataPackage();
            data.SetText(text);
            Clipboard.SetContent(data);
            Toasts.Show("Copied", tone: CfTone.Success);
        }
        catch (COMException)
        {
            Toasts.Show("Another app uses the clipboard", "Try again.", CfTone.Danger);
        }
    }
}
