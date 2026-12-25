using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Imaging;
using System.Runtime.InteropServices;
using Windows.ApplicationModel.DataTransfer;
using Windows.System;

namespace Cofob.Messenger.UI;

/// <summary>What the views share: the state, the open chat, and the messages of the app itself.</summary>
sealed class Session(FrameworkElement root, Store store, Simulation simulation)
{
    CfMediaControl? playing;
    (ContentDialog Dialog, Task Shown)? open;

    public Store Store => store;

    public Simulation Simulation => simulation;

    public Navigator Navigator { get; } = new(chat => store.Chat(chat) is not null);

    public Files Files { get; } = new(store.Storage);

    public CfToasts Toasts { get; } = new();

    /// <summary>The element that opens the dialogs.</summary>
    public FrameworkElement Root => root;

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

    public void ShowUndo(string title, Action undo) => Toasts.Show(new CfToast { Title = title, ActionLabel = "Undo", Action = undo });

    /// <summary>A link of a message can go to a chat of this app or to a website.</summary>
    public async void OpenLink(string address)
    {
        if (Navigator.Follow(address, store)) return;
        // An exception in an event would end the app. Without an app for the protocol, the result is false.
        var isOpen = false;
        try
        {
            isOpen = Navigator.External(address) is { } uri && await Launcher.LaunchUriAsync(uri);
        }
        catch (Exception error) when (error is COMException or UnauthorizedAccessException or ArgumentException)
        {
        }
        if (!isOpen) Toasts.Show("Windows cannot open this link", address, CfTone.Danger);
    }

    /// <summary>Only one sound plays at a time.</summary>
    public T OnlyOne<T>(T player) where T : CfMediaControl
    {
        player.IsPlayingChanged += (_, _) =>
        {
            if (!player.IsPlaying || playing == player) return;
            playing?.Pause();
            playing = player;
        };
        return player;
    }

    /// <summary>A window shows one dialog at a time. A photo in the drawer closes the drawer.</summary>
    public async Task<ContentDialogResult> Show(ContentDialog dialog)
    {
        if (open is { } last)
        {
            last.Dialog.Hide();
            await last.Shown;
        }
        var shown = dialog.ShowAsync(root);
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

    public async void ShowPhotos(IReadOnlyList<Photo> photos, int index) => await Show(new CfLightbox
    {
        Images = photos.Select(photo => new CfLightboxImage(new BitmapImage(Files.AddressOf(photo.Src)), photo.Alt)).ToArray(),
        Index = index,
    });
}
