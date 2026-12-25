namespace Cofob.Messenger;

/// <summary>The sound of the microphone, with the levels for the recorder and for the message.</summary>
public sealed class VoiceRecording
{
    public const int Rate = 16000;

    /// <summary>A level for each 100 ms.</summary>
    const int step = Rate / 10;

    readonly List<short> samples = [];
    readonly List<double> levels = [];

    public TimeSpan Duration => TimeSpan.FromSeconds((double)samples.Count / Rate);

    /// <summary>The volume from 0 to 1, the newest one at the end.</summary>
    public IReadOnlyList<double> Levels => levels;

    public void Add(ReadOnlySpan<short> sound)
    {
        samples.AddRange(sound);
        while ((levels.Count + 1) * step <= samples.Count)
        {
            var part = samples.GetRange(levels.Count * step, step);
            var volume = Math.Sqrt(part.Average(sample => (double)sample * sample)) / short.MaxValue;
            // A quiet voice also moves the bars.
            levels.Add(Math.Min(1, Math.Sqrt(volume) * 1.6));
        }
    }

    /// <summary>The levels of the message. A long one has not more bars than a short one.</summary>
    public IReadOnlyList<double> Waveform(int count = 48) => levels.Count == 0 ? [0] :
    [
        .. Enumerable.Range(0, count).Select(index =>
        {
            var start = index * levels.Count / count;
            var end = Math.Max(start + 1, (index + 1) * levels.Count / count);
            return Math.Round(levels.GetRange(start, end - start).Max(), 2);
        }),
    ];

    public byte[] ToWav()
    {
        var bytes = new byte[samples.Count * 2];
        for (var index = 0; index < samples.Count; index++) BitConverter.TryWriteBytes(bytes.AsSpan(index * 2), samples[index]);
        return VoiceSound.Wav(bytes, Rate, 16);
    }
}
