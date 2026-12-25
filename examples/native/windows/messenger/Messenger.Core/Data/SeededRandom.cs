namespace Cofob.Messenger;

/// <summary>Numbers from 0 to 1 that are the same for each seed.</summary>
sealed class SeededRandom(uint seed)
{
    uint value = seed;

    public double Next()
    {
        value = unchecked((uint)(value * 1664525UL + 1013904223UL));
        return value / 4294967296.0;
    }
}
