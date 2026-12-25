using System.Text.Json;

namespace Cofob.Messenger;

/// <summary>What the app saves: only the differences from the first data, not the 4000 messages of the long conversation.</summary>
sealed record Saved
{
    public int Version { get; init; } = 1;
    public required DateTimeOffset SeededAt { get; init; }
    public required IReadOnlyDictionary<string, Chat> Chats { get; init; }
    public required IReadOnlyDictionary<string, Message[]> Changed { get; init; }
    public required IReadOnlyDictionary<string, string[]> Removed { get; init; }
    public required IReadOnlyList<Folder> Folders { get; init; }
    public required Settings Settings { get; init; }
    public int Events { get; init; }
    public string LastChat { get; init; } = "ridge";
}

/// <summary>The files of the app in one folder. Without access to it, everything works until the app closes.</summary>
public sealed class Storage(string folder)
{
    const string prefix = "file:";

    readonly string state = Path.Combine(folder, "state.json");
    readonly string files = Path.Combine(folder, "files");
    bool isLocked;

    /// <summary>Why the app does not show the saved messages, or null. The window tells it to the person.</summary>
    public string? ReadError { get; private set; }

    /// <summary>The size of the saved messages in bytes.</summary>
    public long StateSize => File.Exists(state) ? new FileInfo(state).Length : 0;

    /// <summary>The size of the photos, files, and voice messages of the user in bytes.</summary>
    public long FilesSize => Directory.Exists(files) ? new DirectoryInfo(files).EnumerateFiles().Sum(file => file.Length) : 0;

    /// <summary>The path of a file, or null if the source is not a file of the user.</summary>
    public string? PathOf(string source) => source.StartsWith(prefix) ? Path.Combine(files, Path.GetFileName(source[prefix.Length..])) : null;

    /// <summary>Copies a file of the user and returns its source for a message.</summary>
    public string Add(string path)
    {
        var (source, target) = Create(Path.GetExtension(path));
        File.Copy(path, target);
        return source;
    }

    public string Add(byte[] bytes, string extension)
    {
        var (source, target) = Create(extension);
        File.WriteAllBytes(target, bytes);
        return source;
    }

    (string Source, string Target) Create(string extension)
    {
        Directory.CreateDirectory(files);
        var name = Guid.NewGuid().ToString("N") + extension;
        return (prefix + name, Path.Combine(files, name));
    }

    /// <summary>Without a result, the app starts with the first data. A file that it cannot read stays.</summary>
    internal Saved? Read()
    {
        (isLocked, ReadError) = (false, null);
        if (!File.Exists(state)) return null;
        try
        {
            if (Parse(File.ReadAllBytes(state)) is { } saved) return saved;
            // The next change writes a new file, so the old one gets another name.
            var copy = Path.Combine(folder, $"state-damaged-{DateTime.Now:yyyyMMdd-HHmmss-fff}.json");
            File.Move(state, copy);
            ReadError = $"The file has an error, or it is from another version of the app. It is now {copy}.";
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            isLocked = true;
            ReadError = $"Windows does not allow the app to use {state}. Until the next start, the app does not save.";
        }
        return null;
    }

    static Saved? Parse(byte[] bytes)
    {
        try
        {
            return JsonSerializer.Deserialize<Saved>(bytes, Seed.Options) is
                { Version: 1, Chats: not null, Changed: not null, Removed: not null, Folders: not null, Settings: not null } saved ? saved : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    internal bool Write(Saved saved)
    {
        // The file has messages that the app did not read.
        if (isLocked) return false;
        try
        {
            Directory.CreateDirectory(folder);
            // A crash while it writes keeps the old file.
            File.WriteAllBytes(state + ".new", JsonSerializer.SerializeToUtf8Bytes(saved, Seed.Options));
            File.Move(state + ".new", state, true);
            return true;
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            return false;
        }
    }

    /// <summary>Deletes the messages and the files. A file that a player still has open stays until the next time.</summary>
    internal void Clear()
    {
        string[] paths =
        [
            state,
            .. Directory.Exists(folder) ? Directory.GetFiles(folder, "state-damaged-*.json") : [],
            .. Directory.Exists(files) ? Directory.GetFiles(files) : [],
        ];
        foreach (var path in paths)
        {
            try
            {
                File.Delete(path);
            }
            catch (Exception error) when (error is IOException or UnauthorizedAccessException)
            {
                // It is only a file without a message.
            }
        }
    }
}
