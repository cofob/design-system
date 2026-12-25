using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.Storage;
using Windows.System;

namespace Cofob.Messenger.UI;

/// <summary>Finds the files of the messages: pictures of the app, files of the user, and the sound of the first voice messages.</summary>
sealed class Files(Storage storage)
{
    readonly string sounds = Directory.CreateDirectory(Path.Combine(Path.GetTempPath(), "cofob-messenger")).FullName;

    public string PathOf(string source)
    {
        if (storage.PathOf(source) is { } path) return path;
        return Path.Combine(AppContext.BaseDirectory, "Assets", source.Replace('/', Path.DirectorySeparatorChar));
    }

    public Uri AddressOf(string source) => new(PathOf(source));

    /// <summary>A picture that needs only the memory for its width on the screen.</summary>
    public BitmapImage? Picture(string? source, int width = 0) => source is null ? null : new(AddressOf(source)) { DecodePixelWidth = width };

    /// <summary>A person can delete a file outside the app.</summary>
    public bool Exists(string? source) => source is not null && File.Exists(PathOf(source));

    public Uri Sound(Voice voice)
    {
        if (!voice.Src.StartsWith(VoiceSound.Prefix)) return AddressOf(voice.Src);
        var path = Path.Combine(sounds, $"{voice.Src[VoiceSound.Prefix.Length..]}.wav");
        if (!File.Exists(path)) File.WriteAllBytes(path, VoiceSound.Hum(voice));
        return new(path);
    }

    /// <summary>Opens a file in its app. The user can also save it from there.</summary>
    public async Task Open(FileItem file)
    {
        var copy = Path.Combine(Directory.CreateDirectory(Path.Combine(sounds, file.Id)).FullName, Path.GetFileName(file.Name));
        // The other app must not change the file of the message, and it shows the first name of the file.
        File.Copy(PathOf(file.Src!), copy, true);
        await Launcher.LaunchFileAsync(await StorageFile.GetFileFromPathAsync(copy));
    }
}
