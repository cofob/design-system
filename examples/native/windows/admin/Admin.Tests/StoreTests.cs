namespace Cofob.Admin.Tests;

[TestClass]
public class StoreTests
{
    [TestMethod]
    public void First_data_is_complete_and_always_the_same()
    {
        using var app = new TestApp();
        var services = app.Store.Services.Items;
        Assert.HasCount(48, services);
        CollectionAssert.AreEqual((string[])["exports", "ocr-worker"], services.Where(service => service.Status == ServiceStatus.Failed).Select(service => service.Id).ToArray());
        Assert.HasCount(14, app.Store.Members.Items);
        Assert.AreEqual("Ines Varga", app.Store.Me!.Name);
        using var again = new TestApp();
        Assert.AreEqual(services[20].Version, again.Store.Services.Items[20].Version);
        CollectionAssert.AreEqual(services[20].Hours.ToArray(), again.Store.Services.Items[20].Hours.ToArray());
    }

    [TestMethod]
    public void Failed_request_keeps_the_old_data_and_can_run_again()
    {
        using var app = new TestApp();
        var before = app.Store.Services.Data;
        app.Store.Change(settings => settings with { IsFailing = true });
        app.Run(app.Store.Services.Load());
        Assert.AreEqual("The server returned 503.", app.Store.Services.Error);
        Assert.AreSame(before, app.Store.Services.Data);
        app.Store.Change(settings => settings with { IsFailing = false });
        app.Store.Reload();
        Assert.IsTrue(app.Store.Services.IsLoading);
        app.Clock.Move(1);
        Assert.IsNull(app.Store.Services.Error);
    }

    [TestMethod]
    public void Change_shows_at_once_and_goes_back_after_an_error()
    {
        using var app = new TestApp();
        var change = app.Store.SetServicesRunning(["blog", "shop"], false);
        Assert.AreEqual(ServiceStatus.Stopped, app.Store.Services.Find("blog")!.Status);
        app.Run(change);
        Assert.AreEqual("2 services stopped", app.Messages.Last.Title);

        app.Store.Change(settings => settings with { IsFailing = true });
        change = app.Store.SetServicesRunning(["blog"], true);
        Assert.AreEqual(ServiceStatus.Running, app.Store.Services.Find("blog")!.Status);
        app.Run(change);
        Assert.AreEqual(ServiceStatus.Stopped, app.Store.Services.Find("blog")!.Status);
        Assert.AreEqual(new("blog did not start", "The server returned 503.", MessageTone.Danger), app.Messages.Last);
    }

    [TestMethod]
    public void Reload_does_not_replace_a_newer_change()
    {
        using var app = new TestApp();
        var load = app.Store.Services.Load();
        app.Clock.Move(0.2);
        _ = app.Store.SetServicesRunning(["blog"], false);
        app.Run(load);
        Assert.AreEqual(ServiceStatus.Stopped, app.Store.Services.Find("blog")!.Status);
    }

    [TestMethod]
    public void Deleted_services_return_with_undo()
    {
        using var app = new TestApp();
        app.Run(app.Store.DeleteServices(["blog"]));
        Assert.IsNull(app.Store.Services.Find("blog"));
        Assert.AreEqual("Undo", app.Messages.Last.ActionLabel);
        app.Messages.Last.Action!();
        app.Clock.Move(1);
        Assert.IsNotNull(app.Store.Services.Find("blog"));
        app.Run(app.Store.Services.Load());
        Assert.HasCount(48, app.Store.Services.Items);
    }

    [TestMethod]
    public void New_service_has_errors_for_its_fields()
    {
        using var app = new TestApp();
        var error = Assert.ThrowsExactly<ApiError>(() => app.Run(app.Store.CreateService(new("Blog", "blog", ServiceType.Web, Region.Helsinki))));
        CollectionAssert.AreEquivalent((string[])["Id", "Repository"], error.Fields!.Keys.ToArray());
        error = Assert.ThrowsExactly<ApiError>(() => app.Run(app.Store.CreateService(new("blog", "git.example.com/a", ServiceType.Web, Region.Helsinki))));
        Assert.AreEqual("blog exists already.", error.Fields!["Id"]);
        app.Run(app.Store.CreateService(new("lamp", "git.example.com/a", ServiceType.Web, Region.Helsinki)));
        Assert.AreEqual(ServiceStatus.Stopped, app.Store.Services.Find("lamp")!.Status);
    }

    [TestMethod]
    public void Settings_of_a_service_stay_in_the_quota()
    {
        using var app = new TestApp();
        var error = Assert.ThrowsExactly<ApiError>(() => app.Run(app.Store.SaveServiceSettings("blog", new("Blog", "main branch", "health", 40, 4096, true))));
        CollectionAssert.AreEquivalent((string[])["Branch", "HealthPath", "Instances"], error.Fields!.Keys.ToArray());
        app.Run(app.Store.SaveServiceSettings("blog", new("Posts", "main", "", 2, 512, false)));
        Assert.AreEqual("Posts", app.Store.Services.Find("blog")!.Description);
    }

    [TestMethod]
    public void Deployment_runs_its_steps_and_goes_live()
    {
        using var app = new TestApp();
        var version = app.Store.Services.Find("blog")!.Version;
        var deployment = app.Run(app.Store.StartDeployment("blog"));
        Assert.AreEqual(version + 1, deployment.Version);
        Assert.AreEqual($"Deploying blog {version + 1}", app.Messages.Last.Title);
        Assert.ThrowsExactly<ApiError>(() => app.Run(app.Store.StartDeployment("blog")));
        app.Clock.Move(10);
        deployment = app.Store.Deployments.Find(deployment.Id)!;
        Assert.AreEqual(DeploymentStatus.Succeeded, deployment.Status);
        Assert.AreEqual($"Version {version + 1} is live", deployment.Steps[^1].Output[^1]);
        Assert.AreEqual(version + 1, app.Store.Services.Find("blog")!.Version);
        Assert.AreEqual($"blog {version + 1} is live", app.Store.VisibleNotifications[0].Title);
        app.Messages.Last.Action!();
        Assert.AreEqual(deployment.Address, app.Navigator.Location.Path);
    }

    [TestMethod]
    public void Deployment_without_a_database_fails_and_succeeds_with_the_variable()
    {
        using var app = new TestApp();
        app.Run(app.Store.StartDeployment("exports"));
        app.Clock.Move(10);
        Assert.AreEqual("error: DATABASE_URL is not set", app.Messages.Last.Description);
        Assert.AreEqual(ServiceStatus.Failed, app.Store.Services.Find("exports")!.Status);

        app.Run(app.Api.Send(server => server.SetVariables("exports", [new("1", "DATABASE_URL", "postgres://db.internal/exports", true)])));
        app.Run(app.Store.StartDeployment("exports"));
        app.Clock.Move(10);
        Assert.AreEqual(ServiceStatus.Running, app.Store.Services.Find("exports")!.Status);
        Assert.AreEqual(IncidentStatus.Resolved, app.Store.Incidents.Find("exports-down")!.Status);
    }

    [TestMethod]
    public void Rollback_skips_the_build_and_can_be_canceled()
    {
        using var app = new TestApp();
        var old = app.Store.Deployments.Items.First(own => own.ServiceId == "blog" && own.Status == DeploymentStatus.Succeeded && own.Version < app.Store.Services.Find("blog")!.Version);
        var deployment = app.Run(app.Store.StartDeployment("blog", old.Version));
        CollectionAssert.AreEqual((string[])["Release", "Check"], deployment.Steps.Select(step => step.Label).ToArray());
        Assert.AreEqual(old.Commit, deployment.Commit);
        app.Run(app.Store.CancelDeployment(deployment.Id));
        app.Clock.Move(10);
        Assert.AreEqual(DeploymentStatus.Canceled, app.Store.Deployments.Find(deployment.Id)!.Status);
        Assert.AreEqual("The deployment was canceled.", app.Messages.Last.Description);
    }

    [TestMethod]
    public void One_owner_stays()
    {
        using var app = new TestApp();
        app.Run(app.Store.RemoveMember(app.Store.Members.Find("tomas-lindqvist")!));
        Assert.IsFalse(app.Run(app.Store.UpdateMember(app.Store.Me! with { Role = Role.Viewer })));
        Assert.AreEqual("One owner must stay.", app.Messages.Last.Description);
        Assert.AreEqual(Role.Owner, app.Store.Me!.Role);
    }

    [TestMethod]
    public void Invitation_needs_new_addresses()
    {
        using var app = new TestApp();
        var error = Assert.ThrowsExactly<ApiError>(() => app.Run(app.Store.Invite(new(["ines.varga@example.com"], Role.Viewer, []))));
        Assert.AreEqual("ines.varga@example.com: already a member.", error.Fields!["Emails"]);
        app.Run(app.Store.Invite(new(["a@example.com", "b@example.com"], Role.Viewer, ["blog"])));
        Assert.AreEqual("2 invitations sent", app.Messages.Last.Title);
        Assert.IsTrue(app.Store.Members.Find("a@example.com")!.IsInvited);
    }

    [TestMethod]
    public void Access_goes_back_after_an_error()
    {
        using var app = new TestApp();
        app.Run(app.Store.ChangeAccess(app.Store.Access.Data!.With(Role.Viewer, Permission.Logs, true)));
        Assert.IsTrue(app.Store.Access.Data!.Allows(Role.Viewer, Permission.Logs));
        app.Store.Change(settings => settings with { IsFailing = true });
        var change = app.Store.ChangeAccess(app.Store.Access.Data!.With(Role.Viewer, Permission.Logs, false));
        Assert.IsFalse(app.Store.Access.Data!.Allows(Role.Viewer, Permission.Logs));
        app.Run(change);
        Assert.IsTrue(app.Store.Access.Data!.Allows(Role.Viewer, Permission.Logs));
    }

    [TestMethod]
    public void Restore_stops_the_service_and_shows_its_progress()
    {
        using var app = new TestApp();
        app.Run(app.Store.StartRestore("blog-backup-1", "shop"));
        app.Clock.Move(1);
        Assert.AreEqual(ServiceStatus.Stopped, app.Store.Services.Find("shop")!.Status);
        Assert.IsGreaterThan(0, app.Store.Backups.Find("blog-backup-1")!.Restore!.Progress);
        app.Clock.Move(6);
        Assert.AreEqual(ServiceStatus.Running, app.Store.Services.Find("shop")!.Status);
        Assert.IsNull(app.Store.Backups.Find("blog-backup-1")!.Restore);
        Assert.AreEqual("shop restored", app.Messages.Last.Title);
    }

    [TestMethod]
    public void Import_reports_its_progress_and_can_fail()
    {
        using var app = new TestApp();
        var progress = new List<int>();
        var import = app.Store.ImportBackup("blog", 1000, progress.Add);
        app.Clock.Move(3);
        app.Run(import);
        Assert.AreEqual(100, progress[^1]);
        Assert.AreEqual(1, app.Store.Backups.Items.Count(backup => backup.Kind == BackupKind.Imported));
        app.Store.Change(settings => settings with { IsFailing = true });
        var error = Assert.ThrowsExactly<ApiError>(() => app.Run(app.Store.ImportBackup("blog", 1000, progress.Add)));
        Assert.AreEqual("The connection was lost at 40%.", error.Message);
    }

    [TestMethod]
    public void Settings_are_saved_and_a_bad_file_stays_in_a_copy()
    {
        using var app = new TestApp();
        app.Store.Change(settings => settings with { Density = Density.Dense, TimeZone = "Asia/Tokyo", Notifications = [NotificationKind.Backups] });
        var again = app.Start().Settings;
        Assert.AreEqual((Density.Dense, "Asia/Tokyo"), (again.Density, again.TimeZone));
        CollectionAssert.AreEqual((NotificationKind[])[NotificationKind.Backups], again.Notifications.ToArray());
        File.WriteAllText(Path.Combine(app.Folder, "settings.json"), """{ "Locale": "xx", "Density": "Dense" }""");
        Assert.AreEqual(Density.Comfortable, app.Start().Settings.Density);
        var copy = Directory.GetFiles(app.Folder, "settings-damaged-*.json").Single();
        Assert.Contains("\"xx\"", File.ReadAllText(copy));
        Assert.Contains(copy, app.Messages.Last.Description);
        File.WriteAllText(Path.Combine(app.Folder, "settings.json"), "{");
        Assert.AreEqual("en-GB", app.Start().Settings.Locale);
        Assert.HasCount(2, Directory.GetFiles(app.Folder, "settings-damaged-*.json"));
    }

    [TestMethod]
    public void Settings_that_another_program_holds_are_not_replaced()
    {
        using var app = new TestApp();
        app.Store.Change(settings => settings with { Density = Density.Dense });
        Store next;
        using (File.Open(Path.Combine(app.Folder, "settings.json"), FileMode.Open, FileAccess.Read, FileShare.None)) next = app.Start();
        Assert.AreEqual("Could not read the settings", app.Messages.Last.Title);
        next.Change(settings => settings with { Density = Density.Compact });
        Assert.AreEqual(Density.Dense, app.Start().Settings.Density);
    }

    [TestMethod]
    public void Notifications_follow_the_settings()
    {
        using var app = new TestApp();
        Assert.HasCount(3, app.Store.VisibleNotifications);
        app.Store.Change(settings => settings with { Notifications = [NotificationKind.Incidents] });
        Assert.HasCount(2, app.Store.VisibleNotifications);
        app.Run(app.Store.MarkNotificationsRead());
        Assert.IsTrue(app.Store.VisibleNotifications.All(notification => notification.IsRead));
    }
}
