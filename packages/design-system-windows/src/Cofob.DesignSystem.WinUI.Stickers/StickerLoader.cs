using System.Security.Cryptography;
using System.Text;

namespace Cofob.DesignSystem;

/// <summary>Gets the files over HTTPS. A file never changes, so a file on the disk is always correct.</summary>
sealed class StickerLoader(string? folder = null, HttpMessageHandler? handler = null)
{
    internal const int MaxFile = 8 * 1024 * 1024;
    const long MaxFolder = 64L * 1024 * 1024;

    readonly string folder = folder ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "cofob-stickers");

    readonly Lazy<HttpClient> client = new(() => new(handler ?? new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(10) })
    {
        Timeout = TimeSpan.FromSeconds(15),
        MaxResponseContentBufferSize = MaxFile,
    });

    public async Task<byte[]> LoadAsync(Uri address, CancellationToken token)
    {
        if (!address.IsAbsoluteUri || address.Scheme != Uri.UriSchemeHttps) throw new ArgumentException($"Not an HTTPS address: {address}", nameof(address));
        var file = Path.Combine(folder, Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(address.AbsoluteUri))));
        // The disk must not stop the window.
        if (await Task.Run(() => Read(file), token) is { } known) return known;
        var bytes = await client.Value.GetByteArrayAsync(address, token);
        await Task.Run(() => Save(file, bytes), token);
        return bytes;
    }

    static byte[]? Read(string file)
    {
        try
        {
            if (!File.Exists(file)) return null;
            File.SetLastWriteTimeUtc(file, DateTime.UtcNow);
            return File.ReadAllBytes(file);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }

    /// <summary>Works without the folder if the disk is full.</summary>
    void Save(string file, byte[] bytes)
    {
        try
        {
            Directory.CreateDirectory(folder);
            var part = $"{file}.{Guid.NewGuid():N}";
            File.WriteAllBytes(part, bytes);
            File.Move(part, file, true);
            var size = 0L;
            foreach (var other in new DirectoryInfo(folder).GetFiles().OrderByDescending(other => other.LastWriteTimeUtc))
            {
                size += other.Length;
                if (size > MaxFolder) other.Delete();
            }
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
        }
    }
}
