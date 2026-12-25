using System.IO.Compression;
using SkiaSharp;
using SkiaSharp.Skottie;

namespace Cofob.DesignSystem;

/// <summary>A picture or an animation. Only one thread can draw it at a time.</summary>
abstract partial class StickerImage : IDisposable
{
    const int MaxVector = 16 * 1024 * 1024;
    const int MaxSide = 2048;

    /// <summary>The time of one run. Zero is a picture.</summary>
    public TimeSpan Duration { get; protected init; }

    protected SKSize Size { get; init; }

    /// <summary>A TGS file is a Lottie animation in a gzip file. The other files are pictures, also with several frames.</summary>
    public static StickerImage Read(byte[] bytes) => bytes is [0x1f, 0x8b, ..] ? new Vector(Unpack(bytes)) : new Bitmap(bytes);

    /// <summary>A small file can have a very large content.</summary>
    static byte[] Unpack(byte[] bytes)
    {
        using var packed = new GZipStream(new MemoryStream(bytes), CompressionMode.Decompress);
        var content = new MemoryStream();
        var buffer = new byte[81920];
        while (packed.Read(buffer) is > 0 and var count)
        {
            if (content.Length + count > MaxVector) throw new InvalidDataException("The sticker is too large.");
            content.Write(buffer, 0, count);
        }
        return content.ToArray();
    }

    /// <summary>
    /// Draws the frame of a time in the middle of the bitmap. A color replaces all colors of the picture. The result is false if
    /// the bitmap already has this frame.
    /// </summary>
    public bool Draw(SKBitmap target, TimeSpan time, SKColor? color)
    {
        if (!Seek(Duration > TimeSpan.Zero ? new(time.Ticks % Duration.Ticks) : TimeSpan.Zero)) return false;
        using var canvas = new SKCanvas(target);
        canvas.Clear();
        var scale = Math.Min(target.Width / Size.Width, target.Height / Size.Height);
        var (width, height) = (Size.Width * scale, Size.Height * scale);
        Draw(canvas, SKRect.Create((target.Width - width) / 2, (target.Height - height) / 2, width, height));
        if (color is { } own) canvas.DrawColor(own, SKBlendMode.SrcIn);
        return true;
    }

    /// <summary>Goes to the frame of a time. The result is false if it is the current frame.</summary>
    protected abstract bool Seek(TimeSpan time);

    protected abstract void Draw(SKCanvas canvas, SKRect place);

    public abstract void Dispose();

    static SKSize Check(float width, float height) =>
        width is > 0 and <= MaxSide && height is > 0 and <= MaxSide ? new(width, height) : throw new InvalidDataException("The sticker has a wrong size.");

    sealed partial class Vector : StickerImage
    {
        readonly Animation animation;
        TimeSpan? current;

        public Vector(byte[] json)
        {
            using var data = SKData.CreateCopy(json);
            animation = Animation.TryCreate(data, out var result) && result is not null ? result : throw new InvalidDataException("Not a Lottie animation.");
            Size = Check(animation.Size.Width, animation.Size.Height);
            Duration = animation.Duration;
        }

        protected override bool Seek(TimeSpan time)
        {
            if (current == time) return false;
            current = time;
            animation.SeekFrameTime(time);
            return true;
        }

        protected override void Draw(SKCanvas canvas, SKRect place) => animation.Render(canvas, place);

        public override void Dispose() => animation.Dispose();
    }

    sealed partial class Bitmap : StickerImage
    {
        readonly SKData data;
        readonly SKCodec codec;
        readonly SKBitmap frame;
        readonly SKCodecFrameInfo[] frames;
        int current = -1;

        public Bitmap(byte[] bytes)
        {
            data = SKData.CreateCopy(bytes);
            codec = SKCodec.Create(data) ?? throw new InvalidDataException("Not a picture.");
            Size = Check(codec.Info.Width, codec.Info.Height);
            frame = new(new SKImageInfo(codec.Info.Width, codec.Info.Height, SKColorType.Bgra8888, SKAlphaType.Premul));
            frames = codec.FrameInfo;
            if (frames.Length > 1) Duration = TimeSpan.FromMilliseconds(frames.Sum(info => Length(info)));
        }

        /// <summary>A frame without a time would make an endless loop.</summary>
        static int Length(SKCodecFrameInfo info) => Math.Max(10, info.Duration);

        protected override bool Seek(TimeSpan time)
        {
            var next = 0;
            for (var end = 0; next < frames.Length - 1 && (end += Length(frames[next])) <= time.TotalMilliseconds;) next++;
            if (next == current) return false;
            // A frame has only the changes to the one before it.
            if (next < current) current = -1;
            while (current < next)
            {
                current++;
                var options = frames.Length < 2 ? SKCodecOptions.Default
                    : new SKCodecOptions(current, frames[current].RequiredFrame < 0 ? -1 : current - 1);
                if (codec.GetPixels(frame.Info, frame.GetPixels(), options) is not (SKCodecResult.Success or SKCodecResult.IncompleteInput))
                {
                    throw new InvalidDataException("The picture has an error.");
                }
            }
            return true;
        }

        protected override void Draw(SKCanvas canvas, SKRect place) => canvas.DrawBitmap(frame, place, new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear), null);

        public override void Dispose()
        {
            frame.Dispose();
            codec.Dispose();
            data.Dispose();
        }
    }
}
