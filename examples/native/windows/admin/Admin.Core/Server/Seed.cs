namespace Cofob.Admin;

/// <summary>The first data of the server.</summary>
sealed class Seed
{
    public const string Me = "ines-varga";

    static readonly (string Name, Role Role)[] people =
    [
        ("Ines Varga", Role.Owner),
        ("Tomas Lindqvist", Role.Owner),
        ("Adaeze Obi", Role.Admin),
        ("Pavel Hrubec", Role.Admin),
        ("Mira Castellan", Role.Developer),
        ("Jonas Eklund", Role.Developer),
        ("Yuna Takemori", Role.Developer),
        ("Rafael Quental", Role.Developer),
        ("Sanne Dekhuijzen", Role.Developer),
        ("Oleh Marchuk", Role.Developer),
        ("Lucia Benavent", Role.Viewer),
        ("Kofi Asantewaa", Role.Viewer),
    ];

    static readonly string[] changes =
    [
        "Return 404 for unknown accounts",
        "Update the database driver",
        "Limit uploads to 25 MB",
        "Fix the time zone in exports",
        "Close idle connections after 60 seconds",
        "Add an index for the list by date",
        "Write request IDs to the log",
        "Retry a failed request two times",
        "Remove the old session table",
        "Compress responses larger than 1 kB",
    ];

    readonly SeededRandom random = new(20);
    readonly DateTimeOffset now;

    public Seed(DateTimeOffset now)
    {
        this.now = now;
        Services = SeedServices.Create(random, now);
        Deployments = [.. Services.SelectMany(CreateDeployments)];
        Variables = Services.ToDictionary(service => service.Id, CreateVariables);
        Members = CreateMembers();
        Backups = [.. Services.Where(service => service.Type == ServiceType.Web).SelectMany(CreateBackups)];
    }

    public IReadOnlyList<Service> Services { get; }

    public IReadOnlyList<Deployment> Deployments { get; }

    public Dictionary<string, IReadOnlyList<Variable>> Variables { get; }

    public IReadOnlyList<Member> Members { get; }

    public IReadOnlyList<Backup> Backups { get; }

    public Access Access { get; } = new(new Dictionary<Role, IReadOnlyList<Permission>>
    {
        [Role.Owner] = Enum.GetValues<Permission>(),
        [Role.Admin] = [.. Enum.GetValues<Permission>().Where(permission => permission != Permission.Billing)],
        [Role.Developer] = [Permission.Read, Permission.Logs, Permission.Deploy, Permission.Variables, Permission.Backup],
        [Role.Viewer] = [Permission.Read],
    });

    public IReadOnlyList<Incident> Incidents =>
    [
        new()
        {
            Id = "exports-down",
            ServiceId = "exports",
            Title = "exports does not start",
            Status = IncidentStatus.Open,
            StartedAt = now.AddHours(-6),
            Updates = [new(now.AddHours(-6), "The check failed: DATABASE_URL is not set.")],
        },
        new()
        {
            Id = "ocr-worker-down",
            ServiceId = "ocr-worker",
            Title = "ocr-worker does not start",
            Status = IncidentStatus.Acknowledged,
            StartedAt = now.AddHours(-6),
            Updates = [new(now.AddHours(-6), "The check failed: DATABASE_URL is not set."), new(now.AddHours(-5), "Pavel Hrubec works on it.")],
        },
        new()
        {
            Id = "search-slow",
            ServiceId = "search",
            Title = "search answers slowly",
            Status = IncidentStatus.Resolved,
            StartedAt = now.AddDays(-2),
            Updates =
            [
                new(now.AddDays(-2), "The 95th percentile is above 2 seconds."),
                new(now.AddDays(-2).AddMinutes(41), "A second instance runs. The time is normal again."),
            ],
        },
    ];

    public IReadOnlyList<Notification> Notifications =>
    [
        new() { Id = "n1", Kind = NotificationKind.Incidents, Title = "exports does not start", Address = "/services/exports", CreatedAt = now.AddHours(-6) },
        new() { Id = "n2", Kind = NotificationKind.Incidents, Title = "ocr-worker does not start", Address = "/services/ocr-worker", CreatedAt = now.AddHours(-6) },
        new()
        {
            Id = "n3",
            Kind = NotificationKind.Backups,
            Title = $"{Services.Count(service => service.Type == ServiceType.Web)} scheduled backups are complete",
            Address = "/backups",
            CreatedAt = now.AddHours(-9),
            IsRead = true,
        },
    ];

    static string IdOf(string name) => name.ToLowerInvariant().Replace(' ', '-');

    Member[] CreateMembers() =>
    [
        .. people.Select((person, index) => new Member
        {
            Id = IdOf(person.Name),
            Name = person.Name,
            Email = $"{person.Name.ToLowerInvariant().Replace(' ', '.')}@example.com",
            Role = person.Role,
            IsOnline = index == 0 || random.Next() < 0.35,
            HasTwoFactor = index == 0 || random.Next() < 0.75,
            LastActiveAt = now.AddHours(index == 0 ? 0 : -random.Integer(1, 200)),
            ServiceIds = person.Role == Role.Viewer ? ["shop", "status", "reports"] : [],
        }),
        CreateInvited("new.colleague@example.com", 2, []),
        CreateInvited("contractor@example.net", 5, ["docs-site"]),
    ];

    Member CreateInvited(string email, int days, string[] services) => new()
    {
        Id = email,
        Name = email,
        Email = email,
        Role = Role.Developer,
        LastActiveAt = now.AddDays(-days),
        IsInvited = true,
        ServiceIds = services,
    };

    IEnumerable<Deployment> CreateDeployments(Service service)
    {
        // The newest deployment of a failed service did not go live.
        var failing = service.Status == ServiceStatus.Failed ? 1 : 0;
        var startedAt = failing > 0 ? now.AddMinutes(-365) : service.DeployedAt;
        var count = random.Integer(4, 9);
        for (var index = 0; index < count; index++)
        {
            var version = service.Version + failing - index;
            var hasFailed = version > service.Version || (version < service.Version && random.Next() < 0.1);
            var steps = Pipeline.CreateSteps(service, version, false);
            if (hasFailed) steps[3] = steps[3] with { Output = Pipeline.Failure };
            yield return new()
            {
                Id = $"{service.Id}-{version}",
                ServiceId = service.Id,
                Version = version,
                Commit = random.Hex(7),
                Message = random.Pick(changes),
                MemberId = IdOf(random.Pick(people[..10]).Name),
                Status = hasFailed ? DeploymentStatus.Failed : DeploymentStatus.Succeeded,
                StartedAt = startedAt,
                FinishedAt = startedAt.AddSeconds(random.Integer(38, 190)),
                Steps = steps,
                Step = 3,
            };
            startedAt = version > service.Version ? service.DeployedAt : startedAt.AddHours(-random.Integer(5, 160)).AddMinutes(-random.Integer(0, 59));
        }
    }

    IReadOnlyList<Variable> CreateVariables(Service service)
    {
        (string Key, string Value, bool IsSecret)[] values =
        [
            ("LOG_LEVEL", "info", false),
            ("PUBLIC_URL", $"https://{service.Id}.example.com", false),
            ("SESSION_SECRET", random.Hex(32), true),
            ("DATABASE_URL", $"postgres://{service.Id}:{random.Hex(12)}@db.internal/{service.Id}", true),
            ("CACHE_TTL_SECONDS", random.Pick(["30", "60", "300"]), false),
        ];
        return
        [
            .. values.Where(value => value.Key != "DATABASE_URL" || service.Status != ServiceStatus.Failed)
                .Select(value => new Variable($"{service.Id}-{value.Key}", value.Key, value.Value, value.IsSecret)),
        ];
    }

    IEnumerable<Backup> CreateBackups(Service service)
    {
        var size = random.Integer(4, 900) * 1_000_000L * (random.Next() < 0.2 ? 9 : 1);
        for (var index = 0; index < 3; index++)
        {
            yield return new()
            {
                Id = $"{service.Id}-backup-{3 - index}",
                ServiceId = service.Id,
                Kind = index == 1 && random.Next() < 0.5 ? BackupKind.Manual : BackupKind.Scheduled,
                Size = (long)(size * (1 - index * 0.013)),
                CreatedAt = now.AddDays(-index).AddMinutes(-random.Integer(60, 360)),
            };
        }
    }
}
