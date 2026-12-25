namespace Cofob.Admin;

static class SeedServices
{
    static readonly (string Id, string Description)[] descriptions =
    [
        ("account-api", "Profiles, sessions, and API tokens"),
        ("audit-log", "Stores who changed what"),
        ("auth", "Sign-in, passkeys, and password reset"),
        ("avatar-resizer", "Makes four sizes of each profile picture"),
        ("billing", "Invoices, payment methods, and refunds"),
        ("blog", "Static blog with 214 posts"),
        ("booking-api", "Reservations and free rooms"),
        ("bounce-handler", "Reads returned mail and blocks bad addresses"),
        ("cache-warmer", "Requests the 500 most read pages after a release"),
        ("calendar", "Shared calendars and iCal export"),
        ("catalog", "Products, prices, and stock"),
        ("checkout", "Cart, shipping, and payment"),
        ("comments", "Comments and moderation queue"),
        ("currency-rates", "Loads exchange rates each hour"),
        ("database-vacuum", "Cleans the main database at night"),
        ("docs-site", "Public documentation"),
        ("exports", "CSV and PDF exports"),
        ("feature-flags", "Flags and percentages for releases"),
        ("feeds", "RSS and Atom feeds"),
        ("geocoder", "Turns addresses into coordinates"),
        ("image-proxy", "Resizes and caches images"),
        ("import-worker", "Reads CSV files from customers"),
        ("invoice-mailer", "Sends invoices on the first day of the month"),
        ("landing", "Home page and price list"),
        ("link-checker", "Finds dead links once a week"),
        ("mailer", "Sends mail and retries for 24 hours"),
        ("map-tiles", "Vector tiles for the maps"),
        ("media", "Video upload and streaming"),
        ("metrics-rollup", "Reduces raw metrics to hours"),
        ("notifications", "Push messages and in-app messages"),
        ("ocr-worker", "Reads text from scanned receipts"),
        ("orders-api", "Orders and returns"),
        ("partners", "Portal for resellers"),
        ("pdf-renderer", "Renders HTML to PDF"),
        ("presence", "Shows who is online"),
        ("queue-monitor", "Restarts queues that stand still"),
        ("recommendations", "Related products"),
        ("reports", "Weekly sales reports"),
        ("scheduler", "Starts jobs at a given time"),
        ("search", "Full-text search over products and posts"),
        ("session-cleaner", "Removes sessions older than 30 days"),
        ("shop", "Storefront"),
        ("sitemap-builder", "Writes the sitemap each night"),
        ("staff", "Internal tools for support"),
        ("status", "Public status page"),
        ("support-inbox", "Tickets from mail and chat"),
        ("thumbnail-worker", "Makes video thumbnails"),
        ("webhook-relay", "Delivers webhooks and keeps failures for retry"),
    ];

    static readonly string[] workers = ["worker", "handler", "warmer", "relay", "scheduler", "monitor", "renderer", "mailer"];
    static readonly string[] jobs = ["cleaner", "vacuum", "rates", "checker", "rollup", "builder", "invoice", "reports"];
    static readonly string[] failed = ["exports", "ocr-worker"];
    static readonly string[] stopped = ["booking-api", "feeds", "partners", "recommendations"];
    static readonly Region[] regions = [Region.Helsinki, Region.Helsinki, Region.Frankfurt, Region.Frankfurt, Region.Ashburn, Region.Singapore];

    /// <summary>The start of the hour or the day in UTC.</summary>
    public static DateTimeOffset Floor(DateTimeOffset time, TimeSpan unit) => new(time.UtcTicks - time.UtcTicks % unit.Ticks, TimeSpan.Zero);

    /// <summary>The values are read in a fixed order, because each one takes the next random number.</summary>
    public static Service[] Create(SeededRandom random, DateTimeOffset now) => [.. descriptions.Select(service =>
    {
        var (id, description) = service;
        var type = jobs.Any(id.Contains) ? ServiceType.Cron : workers.Any(id.Contains) ? ServiceType.Worker : ServiceType.Web;
        var status = failed.Contains(id) ? ServiceStatus.Failed : stopped.Contains(id) ? ServiceStatus.Stopped : ServiceStatus.Running;
        var scale = type switch
        {
            ServiceType.Web => 200 + Math.Pow(random.Next(), 3) * 9000,
            ServiceType.Worker => 120,
            _ => 8,
        };
        return new Service
        {
            Id = id,
            Type = type,
            Status = status,
            Description = description,
            Region = random.Pick(regions),
            Repository = $"git.example.com/platform/{id}",
            Branch = random.Next() < 0.85 ? "main" : "production",
            AutoDeploy = random.Next() < 0.7,
            Instances = type == ServiceType.Cron ? 1 : random.Pick([1, 1, 2, 2, 3]),
            Memory = random.Pick([256, 512, 512, 1024]),
            HealthPath = type == ServiceType.Web ? "/healthz" : "",
            Version = random.Integer(12, 180),
            DeployedAt = now.AddHours(-(0.3 + Math.Pow(random.Next(), 3) * 900)).AddDays(status == ServiceStatus.Failed ? -2 : 0),
            Latency = type == ServiceType.Cron ? random.Integer(900, 4200) : random.Integer(24, 480),
            Hours = CreateHours(random, now, scale, status),
            Uptime = CreateUptime(random, now, status),
        };
    })];

    static Hour[] CreateHours(SeededRandom random, DateTimeOffset now, double scale, ServiceStatus status)
    {
        var end = Floor(now, TimeSpan.FromHours(1));
        var errorRate = 0.0005 + random.Next() * 0.004;
        var outage = random.Next() < 0.2 ? random.Integer(20, 140) : -1;
        return [.. Enumerable.Range(0, 168).Select(index =>
        {
            var time = end.AddHours(index - 167);
            var daytime = 0.55 + 0.45 * Math.Sin((time.Hour - 8) / 24.0 * 2 * Math.PI);
            var weekend = time.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday ? 0.65 : 1;
            var isDown = status == ServiceStatus.Stopped || (status == ServiceStatus.Failed && index > 160);
            var requests = isDown ? 0 : (int)Math.Round(scale * (0.25 + daytime) * weekend * (0.88 + random.Next() * 0.24));
            var rate = Math.Abs(index - outage) < 2 ? 0.08 : errorRate * (0.5 + random.Next());
            return new Hour(time, requests, (int)Math.Round(requests * rate));
        })];
    }

    static UptimeDay[] CreateUptime(SeededRandom random, DateTimeOffset now, ServiceStatus status)
    {
        var today = Floor(now, TimeSpan.FromDays(1));
        return [.. Enumerable.Range(0, 90).Select(index =>
        {
            var minutes = random.Next() < 0.97 ? 0 : random.Next() < 0.7 ? random.Integer(2, 25) : random.Integer(60, 240);
            return new UptimeDay(today.AddDays(index - 89), status == ServiceStatus.Failed && index == 89 ? 360 : minutes);
        })];
    }
}
