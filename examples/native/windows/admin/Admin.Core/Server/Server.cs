using System.Text.RegularExpressions;

namespace Cofob.Admin;

/// <summary>
/// The server that the app simulates. It keeps its data in memory until the app closes. The app calls it only through
/// <see cref="Api"/>.
/// </summary>
public sealed partial class Server
{
    /// <summary>Megabytes that all instances together can use.</summary>
    public const int MemoryLimit = 65_536;

    static readonly TimeSpan lineDelay = TimeSpan.FromMilliseconds(260), restoreDelay = TimeSpan.FromMilliseconds(350);

    readonly IClock clock;
    readonly List<Service> services;
    readonly List<Deployment> deployments;
    readonly Dictionary<string, IReadOnlyList<Variable>> variables;
    readonly List<Member> members;
    readonly List<Backup> backups;
    readonly List<Incident> incidents;
    readonly List<Notification> notifications;
    Access access;
    int nextId = 1;

    public Server(IClock clock)
    {
        this.clock = clock;
        var seed = new Seed(clock.Now);
        services = [.. seed.Services];
        deployments = [.. seed.Deployments];
        variables = seed.Variables;
        members = [.. seed.Members];
        backups = [.. seed.Backups];
        incidents = [.. seed.Incidents];
        notifications = [.. seed.Notifications];
        access = seed.Access;
    }

    static T Find<T>(List<T> items, string id) where T : IItem => items.Find(item => item.Id == id) ?? throw new ApiError($"{id} does not exist.");

    static T Replace<T>(List<T> items, string id, Func<T, T> change) where T : IItem
    {
        var next = change(Find(items, id));
        return items[items.FindIndex(item => item.Id == id)] = next;
    }

    void Notify(NotificationKind kind, string title, string address) =>
        notifications.Insert(0, new() { Id = $"new-{nextId++}", Kind = kind, Title = title, Address = address, CreatedAt = clock.Now });

    static void ThrowIfAny(string message, Dictionary<string, string> errors)
    {
        if (errors.Count > 0) throw new ApiError(message, errors);
    }

    // ---- Services ----

    [GeneratedRegex("^[a-z][a-z0-9-]{1,29}$")]
    private static partial Regex ServiceName { get; }

    [GeneratedRegex(@"^[\w.-]+(/[\w.-]+)+$")]
    private static partial Regex RepositoryAddress { get; }

    [GeneratedRegex(@"^[\w./-]+$")]
    private static partial Regex BranchName { get; }

    public IReadOnlyList<Service> GetServices() => [.. services];

    public Service CreateService(NewService input)
    {
        var errors = new Dictionary<string, string>();
        if (!ServiceName.IsMatch(input.Id)) errors[nameof(Service.Id)] = "Use 2 to 30 lowercase letters, digits, and hyphens. Start with a letter.";
        else if (services.Any(own => own.Id == input.Id)) errors[nameof(Service.Id)] = $"{input.Id} exists already.";
        if (!RepositoryAddress.IsMatch(input.Repository)) errors[nameof(Service.Repository)] = "Enter a repository such as git.example.com/platform/shop.";
        ThrowIfAny("The service has errors.", errors);

        var now = clock.Now;
        var hour = SeedServices.Floor(now, TimeSpan.FromHours(1));
        var today = SeedServices.Floor(now, TimeSpan.FromDays(1));
        var service = new Service
        {
            Id = input.Id,
            Repository = input.Repository,
            Type = input.Type,
            Region = input.Region,
            Status = ServiceStatus.Stopped,
            HealthPath = input.Type == ServiceType.Web ? "/healthz" : "",
            DeployedAt = now,
            Hours = [.. Enumerable.Range(0, 168).Select(index => new Hour(hour.AddHours(index - 167), 0, 0))],
            Uptime = [.. Enumerable.Range(0, 90).Select(index => new UptimeDay(today.AddDays(index - 89), 0))],
        };
        services.Add(service);
        variables[service.Id] = [new($"{service.Id}-DATABASE_URL", "DATABASE_URL", "postgres://db.internal/new", true)];
        return service;
    }

    public void SetServiceStatus(IReadOnlyList<string> ids, ServiceStatus status)
    {
        foreach (var id in ids) Replace(services, id, service => service with { Status = status });
    }

    public Service UpdateService(string id, ServiceSettings settings)
    {
        var errors = new Dictionary<string, string>();
        var used = services.Where(service => service.Id != id).Sum(service => service.Instances * service.Memory);
        if (!BranchName.IsMatch(settings.Branch)) errors[nameof(Service.Branch)] = "Enter a branch without spaces.";
        if (settings.HealthPath.Length > 0 && !settings.HealthPath.StartsWith('/')) errors[nameof(Service.HealthPath)] = "Start the path with a slash.";
        if (used + settings.Instances * settings.Memory > MemoryLimit)
        {
            errors[nameof(Service.Instances)] = $"Only {(MemoryLimit - used) / settings.Memory} instances of this size fit in the memory quota.";
        }
        ThrowIfAny("The settings have errors.", errors);
        return Replace(services, id, service => service with
        {
            Description = settings.Description,
            Branch = settings.Branch,
            HealthPath = settings.HealthPath,
            Instances = settings.Instances,
            Memory = settings.Memory,
            AutoDeploy = settings.AutoDeploy,
        });
    }

    public void DeleteServices(IReadOnlyList<string> ids) => services.RemoveAll(service => ids.Contains(service.Id));

    public void DeleteServiceWithBackups(string id)
    {
        services.RemoveAll(service => service.Id == id);
        backups.RemoveAll(backup => backup.ServiceId == id);
    }

    public void RestoreServices(IReadOnlyList<Service> deleted) => services.AddRange(deleted);

    public IReadOnlyList<LogLine> GetLog(string serviceId, long? after) => Logs.Read(Find(services, serviceId), after, clock.Now);

    public IReadOnlyList<Variable> GetVariables(string serviceId) => variables.GetValueOrDefault(serviceId) ?? [];

    public IReadOnlyList<Variable> SetVariables(string serviceId, IReadOnlyList<Variable> next) => variables[serviceId] = next;

    // ---- Deployments ----

    public IReadOnlyList<Deployment> GetDeployments() => [.. deployments];

    public Deployment GetDeployment(string id) => Find(deployments, id);

    public Deployment StartDeployment(string serviceId, int? rollbackTo)
    {
        var service = Find(services, serviceId);
        var history = deployments.Where(deployment => deployment.ServiceId == serviceId).ToArray();
        if (history.Any(deployment => deployment.Status == DeploymentStatus.Running)) throw new ApiError($"Another deployment of {serviceId} runs.");
        var version = history.Select(deployment => deployment.Version).Append(service.Version).Max() + 1;
        var source = rollbackTo is null ? null : history.FirstOrDefault(deployment => deployment.Version == rollbackTo);
        var plan = Pipeline.CreateSteps(service, version, rollbackTo is not null);
        var hasDatabase = GetVariables(serviceId).Any(variable => variable.Key == "DATABASE_URL" && variable.Value.Length > 0);
        if (!hasDatabase) plan[^1] = plan[^1] with { Output = Pipeline.Failure };
        var deployment = new Deployment
        {
            Id = $"{serviceId}-{version}",
            ServiceId = serviceId,
            Version = version,
            RollbackTo = rollbackTo,
            Commit = source?.Commit ?? $"{0x4f3a21c + version * 7919:x}",
            Message = rollbackTo is null ? "Deploy the last commit" : $"Go back to version {rollbackTo}",
            MemberId = Seed.Me,
            Status = DeploymentStatus.Running,
            StartedAt = clock.Now,
            Steps = [.. plan.Select(step => step with { Output = [] })],
        };
        deployments.Add(deployment);
        clock.After(lineDelay, () => Advance(deployment.Id, plan, hasDatabase));
        return deployment;
    }

    /// <summary>Runs the steps with a timer, like a build machine. The app only asks for the result.</summary>
    void Advance(string id, DeploymentStep[] plan, bool succeeds)
    {
        var deployment = Find(deployments, id);
        if (deployment.Status != DeploymentStatus.Running) return;
        var (step, planned) = (deployment.Steps[deployment.Step], plan[deployment.Step].Output);
        if (step.Output.Count < planned.Count)
        {
            var steps = deployment.Steps.ToArray();
            steps[deployment.Step] = step with { Output = [.. planned.Take(step.Output.Count + 1)] };
            Replace(deployments, id, own => own with { Steps = steps });
        }
        else if (deployment.Step < plan.Length - 1)
        {
            Replace(deployments, id, own => own with { Step = own.Step + 1 });
        }
        else
        {
            Finish(deployment, succeeds);
            return;
        }
        clock.After(lineDelay, () => Advance(id, plan, succeeds));
    }

    void Finish(Deployment deployment, bool isLive)
    {
        var now = clock.Now;
        var (id, version) = (deployment.ServiceId, deployment.Version);
        Replace(deployments, deployment.Id, own => own with { Status = isLive ? DeploymentStatus.Succeeded : DeploymentStatus.Failed, FinishedAt = now });
        // Somebody can delete the service while the deployment runs.
        if (isLive && services.Any(service => service.Id == id))
        {
            Replace(services, id, service => service with { Status = ServiceStatus.Running, Version = version, DeployedAt = now });
            foreach (var incident in incidents.Where(incident => incident.ServiceId == id && incident.Status != IncidentStatus.Resolved).ToArray())
            {
                Replace(incidents, incident.Id, own => own.With(IncidentStatus.Resolved, now, $"Version {version} is live."));
            }
        }
        Notify(NotificationKind.Deployments, isLive ? $"{id} {version} is live" : $"{id} {version} failed", deployment.Address);
    }

    public Deployment CancelDeployment(string id) => Replace(deployments, id, deployment =>
        deployment.Status == DeploymentStatus.Running ? deployment with { Status = DeploymentStatus.Canceled, FinishedAt = clock.Now } : deployment);

    // ---- Members ----

    public IReadOnlyList<Member> GetMembers() => [.. members];

    public Access GetAccess() => access;

    public void SetAccess(Access next) => access = next;

    static void RequireOwner(IEnumerable<Member> members)
    {
        if (!members.Any(member => member.Role == Role.Owner)) throw new ApiError("One owner must stay.");
    }

    public void UpdateMember(Member next)
    {
        RequireOwner(members.Select(member => member.Id == next.Id ? next : member));
        Replace(members, next.Id, _ => next);
    }

    public IReadOnlyList<Member> Invite(Invitation invitation)
    {
        var taken = invitation.Emails.Where(email => members.Any(member => member.Email.Equals(email, StringComparison.OrdinalIgnoreCase))).ToArray();
        if (taken.Length > 0) throw new ApiError("The invitation has errors.", new Dictionary<string, string> { [nameof(Invitation.Emails)] = $"{string.Join(", ", taken)}: already a member." });
        Member[] invited =
        [
            .. invitation.Emails.Select(email => new Member
            {
                Id = email,
                Name = email,
                Email = email,
                Role = invitation.Role,
                ServiceIds = invitation.ServiceIds,
                LastActiveAt = clock.Now,
                IsInvited = true,
            }),
        ];
        members.AddRange(invited);
        return invited;
    }

    public void DeleteMember(string id)
    {
        RequireOwner(members.Where(member => member.Id != id));
        members.RemoveAll(member => member.Id == id);
    }

    public void RestoreMember(Member member) => members.Add(member);

    // ---- Backups ----

    public IReadOnlyList<Backup> GetBackups() => [.. backups];

    public Backup GetBackup(string id) => Find(backups, id);

    public Backup CreateBackup(string serviceId, BackupKind kind, long? size)
    {
        var backup = new Backup
        {
            Id = $"{serviceId}-new-{nextId++}",
            ServiceId = serviceId,
            Kind = kind,
            Size = size ?? backups.Find(own => own.ServiceId == serviceId)?.Size ?? 2_400_000,
            CreatedAt = clock.Now,
        };
        backups.Add(backup);
        return backup;
    }

    public void DeleteBackups(IReadOnlyList<string> ids) => backups.RemoveAll(backup => ids.Contains(backup.Id));

    public void UndeleteBackups(IReadOnlyList<Backup> deleted) => backups.AddRange(deleted);

    public Backup StartRestore(string id, string targetId)
    {
        var before = Find(services, targetId).Status;
        if (Find(backups, id).Restore is not null) throw new ApiError("This backup is in use by another restore.");
        SetServiceStatus([targetId], ServiceStatus.Stopped);
        clock.After(restoreDelay, Continue);
        return Replace(backups, id, backup => backup with { Restore = new(targetId, 0) });

        void Continue()
        {
            // The backup or the service can be deleted during the restore.
            if (backups.Find(own => own.Id == id)?.Restore is { Progress: < 90 } restore)
            {
                Replace(backups, id, own => own with { Restore = restore with { Progress = restore.Progress + 10 } });
                clock.After(restoreDelay, Continue);
                return;
            }
            if (backups.Any(own => own.Id == id)) Replace(backups, id, own => own with { Restore = null });
            if (services.Any(own => own.Id == targetId)) SetServiceStatus([targetId], before);
            Notify(NotificationKind.Backups, $"{targetId} is restored", $"/services/{targetId}");
        }
    }

    // ---- Incidents and notifications ----

    public IReadOnlyList<Incident> GetIncidents() => [.. incidents];

    public void UpdateIncident(string id, IncidentStatus status, string text) => Replace(incidents, id, incident => incident.With(status, clock.Now, text));

    public IReadOnlyList<Notification> GetNotifications() => [.. notifications];

    public void MarkRead(IReadOnlyList<string> ids)
    {
        foreach (var id in ids) Replace(notifications, id, notification => notification with { IsRead = true });
    }
}
