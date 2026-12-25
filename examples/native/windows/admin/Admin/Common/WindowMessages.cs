using Cofob.DesignSystem;

namespace Cofob.Admin.UI;

/// <summary>Shows the messages of the app in a corner of the window.</summary>
sealed class WindowMessages : IMessages
{
    public CfToasts Toasts { get; } = new();

    public void Show(Message message) => Toasts.Show(Fill(new(), message));

    public async void Follow(Task task, Message pending, Message success, Message failure)
    {
        try
        {
            await Toasts.ShowTask(
                Run(),
                Fill(new(), pending),
                (toast, _) => Fill(toast, success with { Tone = MessageTone.Success }),
                (toast, error) => Fill(toast, failure with { Description = error.Message, Tone = MessageTone.Danger }));
        }
        catch (ApiError)
        {
            // The message shows it.
        }

        async Task<bool> Run()
        {
            await task;
            return true;
        }
    }

    static CfToast Fill(CfToast toast, Message message)
    {
        toast.Title = message.Title;
        toast.Description = message.Description;
        toast.Tone = message.Tone switch { MessageTone.Success => CfTone.Success, MessageTone.Danger => CfTone.Danger, _ => CfTone.Default };
        toast.ActionLabel = message.ActionLabel;
        toast.Action = message.Action;
        toast.Duration = message.Duration;
        return toast;
    }
}
