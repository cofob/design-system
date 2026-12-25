using System.Text.Json;
using System.Text.Json.Nodes;

namespace Cofob.DesignSystem;

/// <summary>A point of a recording with a name.</summary>
/// <param name="Time">The time from the start.</param>
/// <param name="Label">The name.</param>
public sealed partial record CfAsciinemaMarker(TimeSpan Time, string Label = "");

/// <summary>How a <see cref="CfAsciinemaPlayer"/> plays.</summary>
public sealed partial record CfAsciinemaOptions
{
    /// <summary>Plays without a click.</summary>
    public bool IsAutoPlay { get; init; }

    /// <summary>How many times it plays. Zero does not stop.</summary>
    public int Loops { get; init; } = 1;

    /// <summary>The first moment.</summary>
    public TimeSpan StartAt { get; init; }

    /// <summary>The speed. 2 is two times as fast.</summary>
    public double Speed { get; init; } = 1;

    /// <summary>The longest pause without output.</summary>
    public TimeSpan? IdleTimeLimit { get; init; }

    /// <summary>What is visible before the start, for example <c>npt:2</c> for the state after 2 seconds.</summary>
    public string? Poster { get; init; }

    /// <summary>Shows the bar with the timeline.</summary>
    public bool HasControls { get; init; } = true;

    /// <summary>The points with a name.</summary>
    public IReadOnlyList<CfAsciinemaMarker> Markers { get; init; } = Array.Empty<CfAsciinemaMarker>();

    /// <summary>Stops at each of the <see cref="Markers"/>.</summary>
    public bool PausesOnMarkers { get; init; }

    /// <summary>The first message for the page.</summary>
    internal string Message(string label, JsonObject style)
    {
        var markers = new JsonArray();
        foreach (var marker in Markers) markers.Add((JsonNode)new JsonArray(marker.Time.TotalSeconds, marker.Label));
        var options = new JsonObject
        {
            ["autoPlay"] = IsAutoPlay,
            ["loop"] = Loops <= 0 ? true : Loops,
            ["startAt"] = StartAt.TotalSeconds,
            ["speed"] = Speed,
            ["controls"] = HasControls ? "auto" : false,
            ["markers"] = markers,
            ["pauseOnMarkers"] = PausesOnMarkers,
        };
        if (IdleTimeLimit is { } limit) options["idleTimeLimit"] = limit.TotalSeconds;
        if (Poster is not null) options["poster"] = Poster;
        return new JsonObject { ["label"] = label, ["options"] = options, ["style"] = style }.ToJsonString();
    }
}
