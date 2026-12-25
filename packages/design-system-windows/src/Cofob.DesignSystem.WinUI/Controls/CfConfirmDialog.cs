using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.DesignSystem;

/// <summary>
/// Asks before an action. <c>Cf.Tone="Danger"</c> is for an action that deletes data. The dialog stays open while
/// <see cref="Action"/> runs, and shows a text if it fails.
/// </summary>
public sealed partial class CfConfirmDialog : ContentDialog, ICfLook
{
    readonly TextBlock error = new() { TextWrapping = TextWrapping.Wrap };
    StackPanel? body;
    bool isRunning;

    /// <summary>Creates the dialog.</summary>
    public CfConfirmDialog()
    {
        PrimaryButtonText = "Confirm";
        CloseButtonText = "Cancel";
        Cf.SetSize(this, CfSize.Sm);
        Cf.SetCloseLabel(this, "");
        error.SetBrush(TextBlock.ForegroundProperty, CfColor.Danger);
        AutomationProperties.SetLiveSetting(error, AutomationLiveSetting.Assertive);
        PrimaryButtonClick += Confirm;
        Closing += (_, args) => args.Cancel = isRunning;
        UpdateLook();
    }

    /// <summary>The action. Without it the dialog closes at once.</summary>
    public Func<Task>? Action { get; set; }

    /// <summary>The text after the action failed.</summary>
    public Func<Exception, string> FormatError { get; set; } = _ => "The action failed. Try again.";

    /// <summary>The text of the last error.</summary>
    internal string ErrorText => error.Text;

    /// <summary>Opens the dialog in the window of an element. The result is true if the person confirms.</summary>
    public async Task<bool> AskAsync(FrameworkElement owner)
    {
        ShowError("");
        return await this.ShowAsync(owner) == ContentDialogResult.Primary;
    }

    /// <summary>Enter confirms, but it does not delete data.</summary>
    void UpdateLook()
    {
        var danger = Cf.GetTone(this) == CfTone.Danger;
        DefaultButton = danger ? ContentDialogButton.Close : ContentDialogButton.Primary;
        if (Application.Current.Resources.TryGetValue($"CfButton{(danger ? CfVariant.Danger : CfVariant.Primary)}MdStyle", out var style))
        {
            PrimaryButtonStyle = (Style)style;
        }
    }

    void ICfLook.UpdateLook() => UpdateLook();

    async void Confirm(ContentDialog dialog, ContentDialogButtonClickEventArgs args)
    {
        if (Action is not { } action) return;
        var deferral = args.GetDeferral();
        var primary = Cf.DialogPart(this, "PrimaryButton") as Button;
        var close = Cf.DialogPart(this, "CloseButton") as Button;
        ShowError("");
        isRunning = true;
        if (primary is not null) Cf.SetIsLoading(primary, true);
        close?.IsEnabled = false;
        try
        {
            await action();
        }
        catch (Exception exception)
        {
            // Every failure of the action stays in the dialog.
            args.Cancel = true;
            ShowError(FormatError(exception));
        }
        finally
        {
            isRunning = false;
            if (primary is not null) Cf.SetIsLoading(primary, false);
            close?.IsEnabled = true;
            deferral.Complete();
        }
    }

    void ShowError(string text)
    {
        error.Text = text;
        error.Visibility = text.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
        if (text.Length == 0)
        {
            // An empty part would have a space around it.
            if (body is not null && body.Children.Count == 1) (Content, body) = (null, null);
            return;
        }
        if (body is null || !ReferenceEquals(Content, body))
        {
            var content = Content;
            Content = null;
            body?.Children.Clear();
            body = new() { Children = { error } };
            body.SetResource(StackPanel.SpacingProperty, "CfSpace4");
            if (content is not null) body.Children.Insert(0, content as UIElement ?? new TextBlock { Text = $"{content}", TextWrapping = TextWrapping.Wrap });
            Content = body;
        }
        FrameworkElementAutomationPeer.CreatePeerForElement(error)?.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);
    }
}
