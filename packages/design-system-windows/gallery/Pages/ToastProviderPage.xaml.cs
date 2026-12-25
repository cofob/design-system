using Cofob.DesignSystem;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml;

namespace Cofob.Gallery.Pages;

public sealed partial class ToastProviderPage : GalleryPage
{
    public ToastProviderPage() => InitializeComponent();

    public CfToasts Toasts { get; } = new();

    /// <summary>The messages stay in the picture.</summary>
    protected override void Ready()
    {
        if (!App.IsSavingPictures) return;
        Toasts.DefaultDuration = TimeSpan.Zero;
        Toasts.Limit = 6;
        Toasts.Show("Changes saved", "The new version is live.");
        foreach (var tone in (CfTone[])[CfTone.Success, CfTone.Warning, CfTone.Danger]) ShowTone(tone);
        Toasts.Show(new CfToast { Title = "Note archived", ActionLabel = "Undo" });
        Toasts.Show(new CfToast { Title = "Uploading photos", Description = "1 of 3", IsPending = true });
    }

    void Save(object sender, RoutedEventArgs args) => Toasts.Show("Changes saved", "The new version is live.");

    void Tones(object sender, RoutedEventArgs args) => ShowTone(Enum.Parse<CfTone>((string)((Button)sender).Tag));

    void ShowTone(CfTone tone) => Toasts.Show(
        tone switch
        {
            CfTone.Success => "Backup finished",
            CfTone.Warning => "Storage is almost full",
            _ => "Backup failed",
        },
        tone: tone);

    void Archive(object sender, RoutedEventArgs args)
    {
        State.Text = "Archived";
        Toasts.Show(new CfToast { Title = "Note archived", ActionLabel = "Undo", Action = () => State.Text = "Active" });
    }

    async void Publish(object sender, RoutedEventArgs args)
    {
        async Task<int> Run()
        {
            await Task.Delay(1500);
            return 12;
        }

        await Toasts.ShowTask(Run(), "Publishing the site",
            (toast, pages) => toast.Title = $"{pages} pages published",
            (toast, _) => toast.Title = "The site was not published");
    }

    async void Import(object sender, RoutedEventArgs args)
    {
        async Task<int> Run()
        {
            await Task.Delay(1500);
            throw new InvalidDataException("The file is empty.");
        }

        try
        {
            await Toasts.ShowTask(Run(), "Importing notes",
                (toast, _) => toast.Title = "Notes imported",
                (toast, error) => (toast.Title, toast.Description) = ("Import failed", error.Message));
        }
        catch (InvalidDataException)
        {
            // The message shows it.
        }
    }

    async void Upload(object sender, RoutedEventArgs args)
    {
        var toast = Toasts.Show(new CfToast { Title = "Uploading photos", Description = "0 of 3", IsPending = true });
        for (var count = 1; count <= 3; count++)
        {
            await Task.Delay(600);
            toast.Description = $"{count} of 3";
        }
        (toast.Title, toast.Description, toast.Tone, toast.IsPending) = ("Photos uploaded", "", CfTone.Success, false);
    }

    void CopyLink(object sender, RoutedEventArgs args) => Toasts.Show(new CfToast { Title = "Link copied", Duration = TimeSpan.FromSeconds(2) });

    // A duration of zero keeps the message until the person closes it.
    void Offline(object sender, RoutedEventArgs args) => Toasts.Show(new CfToast { Title = "Offline", Duration = TimeSpan.Zero });
}
