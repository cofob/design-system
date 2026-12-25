namespace Cofob.Admin;

/// <summary>Returns the same numbers for the same seed, so the data of the demo does not change.</summary>
sealed class SeededRandom(uint seed)
{
    uint state = seed;

    /// <summary>A number from 0 to 1.</summary>
    public double Next()
    {
        unchecked
        {
            state += 0x6d2b79f5;
            var value = (state ^ (state >> 15)) * (1 | state);
            value = (value + (value ^ (value >> 7)) * (61 | value)) ^ value;
            return (value ^ (value >> 14)) / 4294967296.0;
        }
    }

    public int Integer(int min, int max) => min + (int)(Next() * (max - min + 1));

    public T Pick<T>(IReadOnlyList<T> values) => values[(int)(Next() * values.Count)];

    public string Hex(int length) => string.Concat(Enumerable.Range(0, length).Select(_ => $"{(int)(Next() * 16):x}"));
}
