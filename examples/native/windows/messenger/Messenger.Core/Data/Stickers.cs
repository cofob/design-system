namespace Cofob.Messenger;

/// <summary>A sticker. The files are at https://sticks.cfb.wtf, and only the stickers need the network.</summary>
/// <param name="Still">A part of the name of the first picture, or of the only one.</param>
/// <param name="Animation">A part of the name of the animation.</param>
public sealed record Sticker(string Id, string Label, string Emoji, string Still, string? Animation = null)
{
    const string site = "https://sticks.cfb.wtf";

    public Uri Picture => new($"{site}/{Id}.{(Animation is null ? "" : "first-frame.")}{Still}.webp");

    /// <summary>The animation, or the picture of a sticker that does not move.</summary>
    public Uri Source => Animation is null ? Picture : new($"{site}/{Id}.animated.{Animation}.webp");
}

/// <summary>The stickers of one author.</summary>
public sealed record StickerPack(string Id, string Label, Uri Source, IReadOnlyList<Sticker> Stickers);

public static class Stickers
{
    public static IReadOnlyList<StickerPack> Packs { get; } =
    [
        new("animated-chris", "Mouse", new("https://t.me/addstickers/animated_chris"),
        [
            new("animated-chris/002", "Surprised", "👀", "42213f9b4885", "84fc0ddd8504"),
            new("animated-chris/004", "Laughing", "😄", "fc798e78ceb4", "6cee1a9e96d5"),
            new("animated-chris/010", "Birthday cake", "🎂", "1ddf33895ba9", "ad549829fd42"),
            new("animated-chris/012", "Camera", "📷", "095c9531ce36", "2ea56ef2137b"),
            new("animated-chris/013", "Cheese", "🧀", "d8cc5e7b1780", "434479f5b12a"),
            new("animated-chris/015", "Confused", "🤔", "3897001dd704", "67fd0d9babfb"),
            new("animated-chris/017", "Alarmed", "❗", "bab8e6e3fbdd", "d0602f32650a"),
            new("animated-chris/026", "Thumbs up", "👍", "5ac591653627", "708d5f80b56c"),
            new("animated-chris/027", "Coffee", "☕", "4e9c02a4c464", "3268f84b1f50"),
            new("animated-chris/029", "Happy", "😊", "b8418ab5d97c", "b479ab9af53c"),
            new("animated-chris/035", "Big smile", "😁", "2cd9cc8176fd", "f3fd1d75bda6"),
        ]),
        new("ph-silver", "Fox", new("https://t.me/addstickers/PhSilver"),
        [
            new("ph-silver/001", "Loud fox", "😮", "a52e82197e7e"),
            new("ph-silver/011", "Hungry fox", "😋", "3004f23cf8f8"),
            new("ph-silver/016", "Laughing fox", "😄", "dab72e6f0a94"),
            new("ph-silver/020", "Tired fox", "😴", "3e21f811c471"),
            new("ph-silver/021", "Sleeping fox", "💤", "d4507d49bf7d"),
            new("ph-silver/033", "Serious fox", "😐", "833d32c61ad3"),
            new("ph-silver/040", "Doubtful fox", "🤨", "8d4424605d90"),
            new("ph-silver/072", "Calm fox", "🙂", "47b5bc4f7e1e"),
            new("ph-silver/073", "Curious fox", "🤔", "cf5a24c8b007"),
            new("ph-silver/076", "Joking fox", "😝", "ba4f3c4d1e6c"),
            new("ph-silver/077", "Content fox", "😊", "e6925a54f0bf"),
            new("ph-silver/083", "Fox in autumn", "🍂", "de275415e0d0"),
            new("ph-silver/104", "Two foxes", "🤗", "9bb5d6a6aded"),
        ]),
    ];

    public static Sticker? Find(string? id) => Packs.SelectMany(pack => pack.Stickers).FirstOrDefault(sticker => sticker.Id == id);

    public static StickerPack? PackOf(string id) => Packs.FirstOrDefault(pack => id.StartsWith($"{pack.Id}/"));
}
