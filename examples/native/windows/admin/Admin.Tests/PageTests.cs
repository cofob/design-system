namespace Cofob.Admin.Tests;

[TestClass]
public class PageTests
{
    [TestMethod]
    public void Address_has_the_page_and_its_filters()
    {
        var location = Location.Parse("/services?q=a%26b&status=Failed");
        Assert.AreEqual("a&b", location["q"]);
        Assert.AreEqual("services", location.Segment(0));
        Assert.IsNull(location.Segment(1));
        Assert.AreEqual("/services?q=a%26b", $"{location.With(("status", ""))}");
        Assert.AreEqual("", location["page"]);
    }

    [TestMethod]
    public void Filters_do_not_fill_the_history()
    {
        var navigator = new Navigator();
        navigator.Go("/services");
        navigator.SetQuery(("q", "shop"));
        navigator.Go("/services/shop");
        navigator.GoBack();
        Assert.AreEqual("/services?q=shop", $"{navigator.Location}");
        navigator.GoBack();
        Assert.AreEqual("/", $"{navigator.Location}");
        Assert.IsFalse(navigator.CanGoBack);
        navigator.GoForward();
        Assert.AreEqual("/services?q=shop", $"{navigator.Location}");
    }

    [TestMethod]
    public void Guard_keeps_the_page()
    {
        var navigator = new Navigator();
        navigator.Go("/services/shop/variables");
        var answer = new TaskCompletionSource<bool>();
        navigator.Guard = () => answer.Task;
        navigator.Go("/backups");
        // A second move does not open a second question.
        navigator.GoBack();
        answer.SetResult(false);
        Assert.AreEqual("/services/shop/variables", navigator.Location.Path);
        navigator.Guard = () => Task.FromResult(true);
        navigator.GoBack();
        Assert.AreEqual("/", navigator.Location.Path);
        Assert.IsNull(navigator.Guard);
    }

    [TestMethod]
    [DataRow("/services", 48, "account-api")]
    [DataRow("/services?sort=-Name", 48, "webhook-relay")]
    [DataRow("/services?status=Failed", 2, "exports")]
    [DataRow("/services?q=PROFILE", 2, "account-api")]
    [DataRow("/services?sort=other", 48, "account-api")]
    [DataRow("/services?q=nothing", 0, null)]
    public void Services_follow_the_address(string address, int count, string? first)
    {
        using var app = new TestApp();
        var found = ServiceFilter.Select(app.Store.Services.Items, Location.Parse(address));
        Assert.HasCount(count, found);
        Assert.AreEqual(first, found.FirstOrDefault()?.Id);
    }

    [TestMethod]
    [DataRow("", 1, 12)]
    [DataRow("4", 4, 12)]
    [DataRow("5", 5, 2)]
    [DataRow("99", 5, 2)]
    [DataRow("-1", 1, 12)]
    [DataRow("x", 1, 12)]
    public void Page_is_always_there(string page, int number, int count)
    {
        var result = PageOf<int>.Create([.. Enumerable.Range(0, 50)], page, 12);
        Assert.AreEqual((number, count, 5), (result.Page, result.Items.Count, result.Count));
    }

    [TestMethod]
    public void Key_figures_compare_with_the_time_before()
    {
        using var app = new TestApp();
        var figures = KeyFigures.Create(app.Store.Services.Items, app.Store.Deployments.Items);
        Assert.HasCount(24, figures.Requests.History);
        Assert.HasCount(30, figures.Availability.History);
        Assert.AreEqual(figures.Deployments.Value + figures.Deployments.Before, figures.Deployments.History.Sum());
        Assert.IsInRange(0.98, 1, figures.Availability.Value);
        Assert.IsInRange(0.0005, 0.02, figures.ErrorRate.Value);
        var empty = KeyFigures.Create([], []);
        Assert.AreEqual((0, 1), (empty.Requests.Value, empty.Availability.Value));
    }

    [TestMethod]
    public void Variables_need_a_name_that_exists_one_time()
    {
        Variable[] saved = [new("1", "A", "1", false), new("2", "B", "2", false)];
        Assert.IsEmpty(Validation.Check(saved));
        Variable[] current = [saved[0], new("3", "A", "3", false), new("4", "b", "", true)];
        CollectionAssert.AreEquivalent((string[])["1", "3", "4"], Validation.Check(current).Keys.ToArray());
        Assert.AreEqual(3, Validation.CountChanges(saved, current));
        Assert.AreEqual(0, Validation.CountChanges(saved, [saved[1] with { }, saved[0]]));
    }

    [TestMethod]
    public void Log_adds_only_new_lines_and_stops_in_a_pause()
    {
        using var app = new TestApp();
        using var log = new LogFeed(app.Api, app.Clock, "blog");
        log.Load();
        app.Clock.Move(0.5);
        Assert.HasCount(120, log.Lines!);
        app.Clock.Move(30);
        var count = log.Lines!.Count;
        Assert.IsInRange(140, 150, count);
        Assert.HasCount(count, log.Lines.Select(line => line.Id).Distinct());
        log.IsPaused = true;
        app.Clock.Move(30);
        Assert.HasCount(count, log.Lines);
        log.IsPaused = false;
        app.Clock.Move(1);
        Assert.IsGreaterThan(count, log.Lines.Count);
        app.Store.Change(settings => settings with { IsFailing = true });
        app.Clock.Move(2);
        Assert.AreEqual("The server returned 503.", log.Error);

        var errors = LogFeed.Filter(log.Lines, [LogLevel.Error], "").ToArray();
        Assert.IsNotEmpty(errors);
        StringAssert.Matches(LogFeed.Write(errors[..1]), new(@"^2026-05-14T1\d:\d\d:\d\d\.\d{3}Z error .+\n$"));
    }
}
