using System.IO.Compression;
using System.Text;
using Cofob.DesignSystem;

namespace Cofob.Gallery;

/// <summary>Drawings in place of the stickers from the server, because tests and pictures do not use the network.</summary>
static class LocalStickers
{
    const string mouse =
        """
        {"ty":"el","p":{"k":[2,2]},"s":{"k":[3,3]}},{"ty":"el","p":{"k":[6,2]},"s":{"k":[3,3]}},
        {"ty":"sh","ks":{"k":{"c":true,"v":[[1,8],[1,5],[4,2],[7,5],[7,8]],"i":[[0,0],[0,0],[0,0],[0,0],[0,0]],"o":[[0,0],[0,0],[0,0],[0,0],[0,0]]}}}
        """;

    const string heart =
        """
        {"ty":"sh","ks":{"k":{"c":true,"v":[[4,7.5],[1,4.5],[4,1.8],[7,4.5]],"i":[[0,0],[0,0],[-1,-1.6],[1.3,-1.6]],"o":[[0,0],[-1.3,-1.6],[1,-1.6],[0,0]]}}}
        """;

    /// <summary>Gives the same picture at each start, and shows only the first frame.</summary>
    public static void Use()
    {
        CfAnimatedPicture.HasAnimations = false;
        CfAnimatedStickers.Load = Load;
    }

    public static async Task<byte[]> Load(Uri address, CancellationToken token)
    {
        await Task.Yield();
        if (address.AbsolutePath == "/") throw new HttpRequestException("There is no file.");
        return Draw(address.AbsolutePath.Contains("2764") ? heart : mouse);
    }

    /// <summary>A TGS file of one second in which the picture moves to the right.</summary>
    static byte[] Draw(string shapes)
    {
        var json =
            $$$"""
            {"v":"5.7.0","fr":30,"ip":0,"op":30,"w":8,"h":8,"layers":[{"ty":4,"ip":0,"op":30,"st":0,
            "ks":{"p":{"a":1,"k":[{"t":0,"s":[0,0],"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"t":30,"s":[2,0]}]}},
            "shapes":[{"ty":"gr","it":[{{{shapes}}},{"ty":"fl","c":{"k":[0.88,0.11,0.28,1]},"o":{"k":100}},{"ty":"tr"}]}]}]}
            """;
        var file = new MemoryStream();
        using (var packed = new GZipStream(file, CompressionLevel.Fastest)) packed.Write(Encoding.UTF8.GetBytes(json));
        return file.ToArray();
    }
}
