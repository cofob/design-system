namespace Cofob.Admin;

/// <summary>
/// The state of the app and all its changes. A change shows at once if it can go back without a loss, and the others wait for the
/// server.
/// </summary>
public sealed class Store
{
    static readonly TimeSpan pollInterval = TimeSpan.FromMilliseconds(400);

    readonly IClock clock;
    readonly Storage storage;
    readonly Navigator navigator;
    readonly IMessages messages;

    public Store(IClock clock, Api api, Storage storage, Navigator navigator, IMessages messages)
    {
        (this.clock, Api, this.storage, this.navigator, this.messages) = (clock, api, storage, navigator, messages);
        Settings = storage.Read();
        if (storage.ReadError is { } error) messages.Show(new("Could not read the settings", error, MessageTone.Danger) { Duration = TimeSpan.Zero });
        ApplySettings();
        Services = List(server => server.GetServices());
        Deployments = List(server => server.GetDeployments());
        Members = List(server => server.GetMembers());
        Backups = List(server => server.GetBackups());
        Incidents = List(server => server.GetIncidents());
        Notifications = List(server => server.GetNotifications());
        Access = new(() => Api.Send(server => server.GetAccess()), Notify);
    }

    /// <summary>After each change of the data or the settings.</summary>
    public event Action? Changed;

    /// <summary>Requests for data that only one page needs.</summary>
    public Api Api { get; }

    public Collection<Service> Services { get; }
    public Collection<Deployment> Deployments { get; }
    public Collection<Member> Members { get; }
    public Collection<Backup> Backups { get; }
    public Collection<Incident> Incidents { get; }
    public Collection<Notification> Notifications { get; }
    public Resource<Access> Access { get; }

    public Settings Settings { get; private set; }

    public DateTimeOffset Now => clock.Now;

    /// <summary>The member who uses the app.</summary>
    public Member? Me => Members.Find(Seed.Me);

    Collection<T> List<T>(Func<Server, IReadOnlyList<T>> request) where T : class, IItem => new(() => Api.Send(request), Notify, messages);

    void Notify() => Changed?.Invoke();

    public void Change(Func<Settings, Settings> change)
    {
        Settings = change(Settings);
        ApplySettings();
        storage.Write(Settings);
        Notify();
    }

    void ApplySettings() => (Api.Delay, Api.IsFailing) = (TimeSpan.FromMilliseconds(Settings.Delay), Settings.IsFailing);

    /// <summary>Loads everything again that the app has loaded before.</summary>
    public void Reload()
    {
        Again(Services);
        Again(Deployments);
        Again(Members);
        Again(Backups);
        Again(Incidents);
        Again(Notifications);
        Again(Access);

        static void Again<T>(Resource<T> resource) where T : class
        {
            if ((resource.Data is not null || resource.Error is not null) && !resource.IsLoading) _ = resource.Load();
        }
    }

    /// <summary>Runs an action that has no place for its error, and shows the error in a message.</summary>
    public async void RunSafely(string failure, Func<Task> action)
    {
        try
        {
            await action();
        }
        catch (ApiError error)
        {
            messages.Show(new(failure, error.Message, MessageTone.Danger));
        }
    }

    // ---- Services ----

    static string NameOf(IReadOnlyList<string> ids) => ids.Count == 1 ? ids[0] : Texts.Services(ids.Count);

    public async Task CreateService(NewService input) => Services.Put([await Api.Send(server => server.CreateService(input))]);

    public async Task SaveServiceSettings(string id, ServiceSettings settings) => Services.Put([await Api.Send(server => server.UpdateService(id, settings))]);

    public async Task SetServicesRunning(IReadOnlyList<string> ids, bool isRunning)
    {
        var status = isRunning ? ServiceStatus.Running : ServiceStatus.Stopped;
        var isDone = await Services.Change(
            ids,
            service => service with { Status = status },
            () => Api.Send(server => server.SetServiceStatus(ids, status)),
            $"{NameOf(ids)} did not {(isRunning ? "start" : "stop")}");
        if (isDone) messages.Show(new($"{NameOf(ids)} {(isRunning ? "started" : "stopped")}", Tone: MessageTone.Success));
    }

    public void RestartServices(IReadOnlyList<string> ids) => messages.Follow(
        Api.Send(server => server.SetServiceStatus(ids, ServiceStatus.Running)),
        new($"Restarting {NameOf(ids)}"),
        new($"{NameOf(ids)} restarted"),
        new($"{NameOf(ids)} did not restart"));

    public Task DeleteServices(IReadOnlyList<string> ids) => Services.RemoveWithUndo(
        ids,
        new($"{NameOf(ids)} deleted", "The backups stay."),
        $"{NameOf(ids)} was not deleted",
        () => Api.Send(server => server.DeleteServices(ids)),
        services => Api.Send(server => server.RestoreServices(services)));

    public async Task DeleteServiceWithBackups(string id)
    {
        await Api.Send(server => server.DeleteServiceWithBackups(id));
        Services.Remove([id]);
        Backups.Remove([.. Backups.Items.Where(backup => backup.ServiceId == id).Select(backup => backup.Id)]);
        messages.Show(new($"{id} and its backups deleted"));
    }

    // ---- Deployments ----

    /// <summary>Starts a deployment and returns when the server accepts it. A message shows the result later.</summary>
    public async Task<Deployment> StartDeployment(string serviceId, int? rollbackTo = null)
    {
        var started = await Api.Send(server => server.StartDeployment(serviceId, rollbackTo));
        Deployments.Put([started]);
        var name = $"{serviceId} {started.Version}";
        messages.Follow(Follow(started), WithLink($"Deploying {name}"), WithLink($"{name} is live"), WithLink($"{name} is not live"));
        return started;

        Message WithLink(string title) => new(title) { ActionLabel = "Open", Action = () => navigator.Go(started.Address) };
    }

    public void Deploy(string serviceId) => RunSafely($"{serviceId} is not deploying", () => StartDeployment(serviceId));

    /// <summary>Copies the running deployment into the state until it ends.</summary>
    async Task Follow(Deployment deployment)
    {
        while (deployment.Status == DeploymentStatus.Running)
        {
            await Api.Wait(pollInterval);
            try
            {
                deployment = await Api.Send(server => server.GetDeployment(deployment.Id));
                Deployments.Put([deployment]);
            }
            catch (ApiError)
            {
                // The deployment continues without the app. The next request can succeed.
            }
        }
        _ = Services.Load();
        _ = Incidents.Load();
        _ = Notifications.Load();
        if (deployment.Status == DeploymentStatus.Failed) throw new ApiError(deployment.Steps[deployment.Step].Output[0]);
        if (deployment.Status == DeploymentStatus.Canceled) throw new ApiError("The deployment was canceled.");
    }

    public async Task CancelDeployment(string id) => Deployments.Put([await Api.Send(server => server.CancelDeployment(id))]);

    // ---- Members ----

    public Task<bool> UpdateMember(Member next) => Members.Change(
        [next.Id], _ => next, () => Api.Send(server => server.UpdateMember(next)), $"{next.Name} did not change");

    public async Task Invite(Invitation invitation)
    {
        var invited = await Api.Send(server => server.Invite(invitation));
        Members.Put(invited);
        messages.Show(new(invited.Count == 1 ? "1 invitation sent" : $"{invited.Count} invitations sent", Tone: MessageTone.Success));
    }

    public Task RemoveMember(Member member) => Members.RemoveWithUndo(
        [member.Id],
        new(member.IsInvited ? $"Invitation for {member.Email} withdrawn" : $"{member.Name} removed"),
        $"{member.Name} was not removed",
        () => Api.Send(server => server.DeleteMember(member.Id)),
        members => Api.Send(server => server.RestoreMember(members[0])));

    public async Task ChangeAccess(Access access)
    {
        try
        {
            await Access.Change(access, () => Api.Send(server => server.SetAccess(access)));
        }
        catch (ApiError error)
        {
            messages.Show(new("The access did not change", error.Message, MessageTone.Danger));
        }
    }

    // ---- Backups ----

    public void CreateBackup(string serviceId)
    {
        messages.Follow(
            Create(),
            new($"Backing up {serviceId}"),
            new($"Backup of {serviceId} created") { ActionLabel = "Open", Action = () => navigator.Go($"/backups?service={serviceId}") },
            new($"No backup of {serviceId}"));

        async Task Create() => Backups.Put([await Api.Send(server => server.CreateBackup(serviceId, BackupKind.Manual, null))]);
    }

    public async Task ImportBackup(string serviceId, long size, Action<int> report)
    {
        Backups.Put([await Api.UploadBackup(serviceId, size, report)]);
        report(100);
    }

    public async Task StartRestore(string id, string targetId)
    {
        var started = await Api.Send(server => server.StartRestore(id, targetId));
        Backups.Put([started]);
        _ = Services.Load();
        messages.Follow(FollowRestore(started), new($"Restoring {targetId}"), new($"{targetId} restored"), new($"{targetId} was not restored"));
    }

    async Task FollowRestore(Backup backup)
    {
        while (backup.Restore is not null)
        {
            await Api.Wait(pollInterval);
            try
            {
                backup = await Api.Send(server => server.GetBackup(backup.Id));
                Backups.Put([backup]);
            }
            catch (ApiError)
            {
                // The restore continues without the app.
            }
        }
        _ = Services.Load();
        _ = Notifications.Load();
    }

    public Task DeleteBackup(Backup backup) => Backups.RemoveWithUndo(
        [backup.Id],
        new($"Backup of {backup.ServiceId} deleted"),
        "The backup was not deleted",
        () => Api.Send(server => server.DeleteBackups([backup.Id])),
        backups => Api.Send(server => server.UndeleteBackups(backups)));

    // ---- Incidents and notifications ----

    public Task SetIncidentStatus(Incident incident, IncidentStatus status, string text) => Incidents.Change(
        [incident.Id],
        own => own.With(status, clock.Now, text),
        () => Api.Send(server => server.UpdateIncident(incident.Id, status, text)),
        "The incident did not change");

    /// <summary>The notifications that the person wants to see, from the newest.</summary>
    public IReadOnlyList<Notification> VisibleNotifications =>
        [.. Notifications.Items.Where(own => Settings.Notifications.Contains(own.Kind)).OrderByDescending(own => own.CreatedAt)];

    public Task MarkNotificationsRead()
    {
        string[] ids = [.. VisibleNotifications.Where(notification => !notification.IsRead).Select(notification => notification.Id)];
        return ids.Length == 0 ? Task.CompletedTask : Notifications.Change(
            ids, notification => notification with { IsRead = true }, () => Api.Send(server => server.MarkRead(ids)), "The notifications did not change");
    }
}
