using System.Text;

namespace Cofob.Messenger;

/// <summary>Voice messages of the first data. The sound is made from the levels when a person opens the message.</summary>
public static class VoiceSound
{
    public const int Rate = 8000;

    public const string Prefix = "voice:";

    /// <summary>The levels for a source such as "voice:3".</summary>
    internal static Voice Create(Voice voice)
    {
        var seed = uint.Parse(voice.Src[Prefix.Length..]);
        var random = new SeededRandom(seed);
        return voice with
        {
            Waveform = [.. Enumerable.Range(0, 48).Select(index => Math.Round((Math.Sin(index * 0.55 + seed) > -0.55 ? 1 : 0.12) * (0.35 + random.Next() * 0.65), 2))],
        };
    }

    /// <summary>A WAV file with a humming voice.</summary>
    public static byte[] Hum(Voice voice)
    {
        var length = (int)Math.Round(voice.Duration * Rate);
        var bytes = new byte[length];
        double phase = 0;
        for (var index = 0; index < length; index++)
        {
            var position = (double)index / length * (voice.Waveform.Count - 1);
            var (left, right) = (voice.Waveform[(int)position], voice.Waveform[(int)Math.Ceiling(position)]);
            var level = left + (right - left) * (position % 1);
            phase += 2 * Math.PI * (130 + 30 * Math.Sin(index / 2600.0)) / Rate;
            var sound = Math.Sin(phase) + 0.5 * Math.Sin(2 * phase) + 0.25 * Math.Sin(3 * phase);
            bytes[index] = (byte)(128 + Math.Round(sound * level * 45));
        }
        return Wav(bytes, Rate, 8);
    }

    /// <summary>Puts the header of a WAV file with one channel before the samples.</summary>
    public static byte[] Wav(byte[] samples, int rate, int bits)
    {
        using var stream = new MemoryStream();
        using var writer = new BinaryWriter(stream, Encoding.ASCII);
        writer.Write("RIFF"u8);
        writer.Write(36 + samples.Length);
        writer.Write("WAVEfmt "u8);
        writer.Write(16);
        writer.Write((short)1);
        writer.Write((short)1);
        writer.Write(rate);
        writer.Write(rate * bits / 8);
        writer.Write((short)(bits / 8));
        writer.Write((short)bits);
        writer.Write("data"u8);
        writer.Write(samples.Length);
        writer.Write(samples);
        return stream.ToArray();
    }
}
