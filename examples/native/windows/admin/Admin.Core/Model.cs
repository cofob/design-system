namespace Cofob.Admin;

/// <summary>Something with an ID that is unique in its list.</summary>
public interface IItem
{
    string Id { get; }
}

public enum ServiceStatus { Running, Stopped, Failed }

public enum ServiceType { Web, Worker, Cron }

public enum Region { Helsinki, Frankfurt, Ashburn, Singapore }

/// <summary>Traffic of one hour.</summary>
public sealed record Hour(DateTimeOffset Time, int Requests, int Errors);

public sealed record UptimeDay(DateTimeOffset Time, int DowntimeMinutes);

public sealed record Service : IItem
{
    public static IReadOnlyList<int> MemorySizes { get; } = [256, 512, 1024, 2048, 4096];

    /// <summary>The name. It is unique and does not change.</summary>
    public required string Id { get; init; }
    public required ServiceType Type { get; init; }
    public required Region Region { get; init; }
    public required ServiceStatus Status { get; init; }
    public required string Repository { get; init; }
    public string Branch { get; init; } = "main";
    public string Description { get; init; } = "";
    public bool AutoDeploy { get; init; } = true;
    public int Instances { get; init; } = 1;
    /// <summary>Megabytes for each instance.</summary>
    public int Memory { get; init; } = 256;
    public string HealthPath { get; init; } = "";
    /// <summary>The number of the version that is live, or 0.</summary>
    public int Version { get; init; }
    public DateTimeOffset DeployedAt { get; init; }
    /// <summary>95th percentile of the response time in milliseconds.</summary>
    public int Latency { get; init; }
    /// <summary>The last seven days, from the oldest to the newest hour.</summary>
    public required IReadOnlyList<Hour> Hours { get; init; }
    /// <summary>The last 90 days, from the oldest to the newest day.</summary>
    public required IReadOnlyList<UptimeDay> Uptime { get; init; }
}

public sealed record NewService(string Id, string Repository, ServiceType Type, Region Region);

public sealed record ServiceSettings(string Description, string Branch, string HealthPath, int Instances, int Memory, bool AutoDeploy);

public enum DeploymentStatus { Running, Succeeded, Failed, Canceled }

public sealed record DeploymentStep(string Label, string Command, IReadOnlyList<string> Output);

public sealed record Deployment : IItem
{
    public required string Id { get; init; }
    public required string ServiceId { get; init; }
    public required int Version { get; init; }
    /// <summary>The version that a rollback starts again.</summary>
    public int? RollbackTo { get; init; }
    public required string Commit { get; init; }
    public required string Message { get; init; }
    public required string MemberId { get; init; }
    public required DeploymentStatus Status { get; init; }
    public required DateTimeOffset StartedAt { get; init; }
    public DateTimeOffset? FinishedAt { get; init; }
    public required IReadOnlyList<DeploymentStep> Steps { get; init; }
    /// <summary>The index of the step that runs, or of the last step that ran.</summary>
    public int Step { get; init; }

    public string Address => AddressOf(ServiceId, Version);

    public static string AddressOf(string serviceId, int version) => $"/services/{serviceId}/deployments/{version}";
}

public enum LogLevel { Debug, Info, Warn, Error }

public sealed record LogLine(long Id, DateTimeOffset Time, LogLevel Level, string Text);

public sealed record Variable(string Id, string Key, string Value, bool IsSecret);

public enum Role { Owner, Admin, Developer, Viewer }

public sealed record Member : IItem
{
    public required string Id { get; init; }
    public required string Name { get; init; }
    public required string Email { get; init; }
    public required Role Role { get; init; }
    public bool IsOnline { get; init; }
    public bool HasTwoFactor { get; init; }
    public required DateTimeOffset LastActiveAt { get; init; }
    /// <summary>An invitation that nobody accepted yet.</summary>
    public bool IsInvited { get; init; }
    /// <summary>Services that the member can open. An empty list means all services.</summary>
    public IReadOnlyList<string> ServiceIds { get; init; } = [];
}

public sealed record Invitation(IReadOnlyList<string> Emails, Role Role, IReadOnlyList<string> ServiceIds);

public enum Permission { Read, Logs, Deploy, Variables, Delete, Backup, Restore, Members, Billing }

public static class Permissions
{
    public static (string Label, string Description) Text(this Permission permission) => permission switch
    {
        Permission.Read => ("See services", "Status, traffic, and settings"),
        Permission.Logs => ("Read logs", "Live lines and downloads"),
        Permission.Deploy => ("Deploy", "Start, cancel, and roll back"),
        Permission.Variables => ("Change variables", "Secrets too"),
        Permission.Delete => ("Delete services", "With all backups"),
        Permission.Backup => ("Create backups", "By hand and by import"),
        Permission.Restore => ("Restore backups", "Replaces the data of a service"),
        Permission.Members => ("Manage members", "Invitations and roles"),
        _ => ("Manage billing", "Payment method and invoices"),
    };
}

/// <summary>What each role can do.</summary>
public sealed record Access(IReadOnlyDictionary<Role, IReadOnlyList<Permission>> Roles)
{
    public bool Allows(Role role, Permission permission) => Roles[role].Contains(permission);

    public Access With(Role role, Permission permission, bool isAllowed)
    {
        var permissions = Enum.GetValues<Permission>().Where(own => own == permission ? isAllowed : Allows(role, own)).ToArray();
        return new(new Dictionary<Role, IReadOnlyList<Permission>>(Roles) { [role] = permissions });
    }
}

public enum BackupKind { Scheduled, Manual, Imported }

public sealed record Restore(string TargetId, int Progress);

public sealed record Backup : IItem
{
    public required string Id { get; init; }
    public required string ServiceId { get; init; }
    public required BackupKind Kind { get; init; }
    public required long Size { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
    /// <summary>The restore that runs now.</summary>
    public Restore? Restore { get; init; }
}

public enum IncidentStatus { Open, Acknowledged, Resolved }

public sealed record IncidentUpdate(DateTimeOffset Time, string Text);

public sealed record Incident : IItem
{
    public required string Id { get; init; }
    public required string ServiceId { get; init; }
    public required string Title { get; init; }
    public required IncidentStatus Status { get; init; }
    public required DateTimeOffset StartedAt { get; init; }
    public required IReadOnlyList<IncidentUpdate> Updates { get; init; }

    public Incident With(IncidentStatus status, DateTimeOffset time, string text) => this with { Status = status, Updates = [.. Updates, new(time, text)] };
}

public enum NotificationKind { Deployments, Backups, Incidents }

public sealed record Notification : IItem
{
    public required string Id { get; init; }
    public required NotificationKind Kind { get; init; }
    public required string Title { get; init; }
    public required string Address { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
    public bool IsRead { get; init; }
}
