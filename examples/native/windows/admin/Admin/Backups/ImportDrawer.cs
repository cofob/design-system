using Cofob.DesignSystem;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Cofob.Admin.UI;

/// <summary>Uploads backups from files. The files with an error stay, so that the person can try again later.</summary>
sealed class ImportDrawer
{
    readonly Session session;
    readonly CfCombobox service = new() { Header = "Service" };
    readonly CfFileUpload files = new()
    {
        Header = "Files",
        Description = "Up to 5 files with the ending zst, zip, or sql. 2 GB each.",
        Accept = ".zst,.zip,.sql",
        IsMultiple = true,
        MaxFiles = 5,
        MaxSize = 2_000_000_000,
    };
    readonly Button upload;
    readonly HashSet<CfUploadFile> running = [];

    public ImportDrawer(Session session)
    {
        this.session = session;
        upload = Parts.Button("Upload", () =>
        {
            foreach (var file in Waiting) Upload(file);
        });
        Cf.SetIsRequired(service, true);
        service.SelectionChanged += (_, _) => ShowState();
        files.FilesChanged += (_, _) => ShowState();
        files.RetryRequested += (_, file) => Upload(file);
        Update();
        ShowState();
    }

    CfUploadFile[] Waiting => [.. files.Files.Where(file => file.Progress is null && file.Error.Length == 0)];

    /// <summary>The services can load while the drawer is open.</summary>
    public void Update()
    {
        string[] names = [.. session.Store.Services.Items.Select(own => own.Id).Order(StringComparer.Ordinal)];
        if (service.Options.Select(option => option.Value).SequenceEqual(names)) return;
        service.Options.Clear();
        foreach (var name in names) service.Options.Add(Parts.Option(name));
    }

    public async Task Open()
    {
        // An element can have only one parent, and the last drawer still has these.
        var content = new StackPanel { Gap = CfGap.Md, Children = { service, files, upload } };
        await session.Show(new CfDrawer { Title = "Import backup", Content = content });
        content.Children.Clear();
        files.Files = files.Files.Where(file => file.Progress != 100).ToList();
        ShowState();
    }

    async void Upload(CfUploadFile file)
    {
        running.Add(file);
        (file.Progress, file.Error) = (0, "");
        ShowState();
        try
        {
            await session.Store.ImportBackup(service.SelectedValue, file.Size, progress => file.Progress = progress);
        }
        catch (ApiError error)
        {
            (file.Progress, file.Error) = (null, error.Message);
        }
        running.Remove(file);
        ShowState();
    }

    void ShowState()
    {
        upload.IsLoading = running.Count > 0;
        if (running.Count == 0) upload.IsEnabled = service.SelectedValue.Length > 0 && Waiting.Length > 0;
        // All files of an upload are for the same service.
        service.IsEnabled = files.Files.All(file => file.Progress is null && file.Error.Length == 0);
    }
}
