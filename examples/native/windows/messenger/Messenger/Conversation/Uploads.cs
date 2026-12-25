using System.Runtime.InteropServices;
using Cofob.DesignSystem;
using Windows.Graphics.Imaging;
using Windows.Storage;

namespace Cofob.Messenger.UI;

/// <summary>Files of the user in the composer.</summary>
static class Uploads
{
    const long largest = 25_000_000;

    static readonly string[] media = [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".heic", ".mp4", ".mov", ".wmv", ".mkv", ".webm"];

    public static bool IsTooLarge(CfUploadFile file) => file.Size > largest;

    public static async Task<IReadOnlyList<CfUploadFile>> Choose(Microsoft.UI.WindowId window, bool isMedia)
    {
        var picker = new Microsoft.Windows.Storage.Pickers.FileOpenPicker(window);
        foreach (var type in isMedia ? media : ["*"]) picker.FileTypeFilter.Add(type);
        return (await picker.PickMultipleFilesAsync()).Select(file => CfUploadFile.FromPath(file.Path)).ToArray();
    }

    /// <summary>Copies the files. Photos become an album, one video a player, and the others a list of files.</summary>
    public static async Task<Message> ToMessage(IEnumerable<CfUploadFile> uploads, Storage storage)
    {
        var photos = new List<Photo>();
        var files = new List<(FileItem Item, string Type)>();
        foreach (var upload in uploads)
        {
            var file = upload.File ?? await StorageFile.GetFileFromPathAsync(upload.Path);
            var source = storage.Add(await ReadAll(file), Path.GetExtension(upload.Name));
            if (file.ContentType.StartsWith("image/") && await ReadPhoto(file, source, upload.Name) is { } photo) photos.Add(photo);
            else files.Add((new(Guid.NewGuid().ToString("N"), upload.Name, upload.Size, source), file.ContentType));
        }
        var hasVideo = files is [(_, var type)] && type.StartsWith("video/");
        return new()
        {
            Photos = photos,
            Video = hasVideo ? new(files[0].Item.Src!, files[0].Item.Name, 0) : null,
            Files = hasVideo ? Array.Empty<FileItem>() : files.Select(file => file.Item).ToArray(),
        };
    }

    static async Task<byte[]> ReadAll(StorageFile file)
    {
        using var stream = await file.OpenStreamForReadAsync();
        using var bytes = new MemoryStream();
        await stream.CopyToAsync(bytes);
        return bytes.ToArray();
    }

    /// <summary>Windows cannot show each picture format. The others are files.</summary>
    static async Task<Photo?> ReadPhoto(StorageFile file, string source, string name)
    {
        try
        {
            using var stream = await file.OpenReadAsync();
            var decoder = await BitmapDecoder.CreateAsync(stream);
            return new(source, (int)decoder.OrientedPixelWidth, (int)decoder.OrientedPixelHeight, name);
        }
        catch (COMException)
        {
            return null;
        }
    }
}
