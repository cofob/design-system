namespace Cofob.Admin;

static class Logs
{
    const int interval = 1100, most = 120;

    /// <summary>Returns the lines after <paramref name="after"/>, or the last 120 lines. A line depends only on its number.</summary>
    public static IReadOnlyList<LogLine> Read(Service service, long? after, DateTimeOffset now)
    {
        if (service.Status != ServiceStatus.Running) return [];
        var last = now.ToUnixTimeMilliseconds() / interval;
        var first = Math.Max((after ?? -1) + 1, last - most + 1);
        return [.. Enumerable.Range(0, (int)Math.Max(0, last - first + 1)).Select(index => CreateLine(service, first + index))];
    }

    static LogLine CreateLine(Service service, long id)
    {
        var random = new SeededRandom(unchecked((uint)(id * 7 + service.Id.Length * 131)));
        random.Next();
        var level = random.Next() switch
        {
            < 0.2 => LogLevel.Debug,
            < 0.88 => LogLevel.Info,
            < 0.96 => LogLevel.Warn,
            _ => LogLevel.Error,
        };
        var path = random.Pick(["/", "/login", "/api/items", "/api/items/4812", "/api/search?q=lamp", "/export"]);
        string[] texts = level switch
        {
            LogLevel.Debug => [$"cache hit key={random.Hex(8)}", "pool: 4 of 20 connections in use"],
            LogLevel.Info =>
            [
                $"GET {path} 200 {random.Integer(4, 240)} ms",
                $"POST {path} 201 {random.Integer(20, 400)} ms",
                $"job {random.Hex(6)} finished in {random.Integer(1, 40)} s",
            ],
            LogLevel.Warn => [$"GET {path} took {random.Integer(1100, 4800)} ms", "retry 1 of 2: upstream closed the connection"],
            _ => [$"GET {path} 500: connection to db.internal timed out", $"job {random.Hex(6)} failed: out of memory"],
        };
        return new(id, DateTimeOffset.FromUnixTimeMilliseconds(id * interval), level, random.Pick(texts));
    }
}
