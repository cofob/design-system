using System.Text.RegularExpressions;

namespace Cofob.DesignSystem;

/// <summary>Checks the addresses of links and images. The text can come from a person who is not trusted.</summary>
static partial class MarkdownUrl
{
    public static readonly IReadOnlyList<string> LinkProtocols = new[] { "http", "https", "mailto", "tel" };
    public static readonly IReadOnlyList<string> ImageProtocols = new[] { "http", "https" };

    /// <summary>Browsers ignore these characters. With them, <c>java\nscript:</c> is a protocol.</summary>
    [GeneratedRegex(@"[\u0000-\u0020\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]")]
    private static partial Regex Ignored { get; }

    [GeneratedRegex(@"^([^:/?#\\]*):")]
    private static partial Regex Protocol { get; }

    static bool StartsWithHost(string url) => url.Length > 1 && url[0] is '/' or '\\' && url[1] is '/' or '\\';

    static bool Contains(IReadOnlyList<string> protocols, string protocol) =>
        protocols.Any(allowed => allowed.TrimEnd(':').Equals(protocol, StringComparison.OrdinalIgnoreCase));

    /// <summary>The address is relative or has an allowed protocol.</summary>
    public static bool IsAllowed(string url, IReadOnlyList<string> protocols)
    {
        var compact = Ignored.Replace(url, "");
        if (StartsWithHost(compact)) return Contains(protocols, "https") || Contains(protocols, "http");
        return Protocol.Match(compact) is not { Success: true } match || Contains(protocols, match.Groups[1].Value);
    }

    /// <summary>
    /// The address for Windows, or null for a relative one. Windows reads an address with two slashes as a network folder,
    /// so it gets the protocol of a website first.
    /// </summary>
    public static Uri? Absolute(string url, IReadOnlyList<string> protocols)
    {
        var compact = Ignored.Replace(url, "");
        if (StartsWithHost(compact)) url = (Contains(protocols, "https") ? "https://" : "http://") + compact.TrimStart('/', '\\').Replace('\\', '/');
        else if (!Protocol.IsMatch(compact)) return null;
        return Uri.TryCreate(url, UriKind.Absolute, out var address) && Contains(protocols, address.Scheme) ? address : null;
    }

    [GeneratedRegex(@"^[^\s/:@]+@[^\s/:@]+\.[^\s/:@]+$")]
    private static partial Regex Email { get; }

    [GeneratedRegex(@"^(?:[\w-]+\.)+\p{L}{2,}(?::\d+)?(?:[/?#]|$)")]
    private static partial Regex Host { get; }

    /// <summary>The address that a person means with <c>example.com</c> or <c>name@example.com</c>, or null if it is not allowed.</summary>
    public static string? Complete(string text, IReadOnlyList<string> protocols)
    {
        var url = text.Trim();
        if (url.Length == 0) return null;
        if (Email.IsMatch(url)) url = $"mailto:{url}";
        else if (Host.IsMatch(url)) url = $"https://{url}";
        return IsAllowed(url, protocols) ? url : null;
    }
}
