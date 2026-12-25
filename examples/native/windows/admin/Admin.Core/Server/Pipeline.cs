namespace Cofob.Admin;

/// <summary>The four steps of a deployment with their full output.</summary>
static class Pipeline
{
    public static IReadOnlyList<string> Failure { get; } = ["error: DATABASE_URL is not set", "The release was stopped"];

    public static DeploymentStep[] CreateSteps(Service service, int version, bool isRollback)
    {
        var image = $"registry.example.com/{service.Id}:{version}";
        DeploymentStep[] release =
        [
            new("Release", $"berth release {service.Id} --version {version}",
                [.. Enumerable.Range(1, service.Instances).Select(index => $"Instance {index} of {service.Instances}: started in {service.Region}")]),
            new("Check", $"berth check {service.Id}",
                ["Found all variables", service.HealthPath.Length > 0 ? $"GET {service.HealthPath}: 200 in 18 ms" : "The process answers", $"Version {version} is live"]),
        ];
        // A rollback uses an image that exists already.
        if (isRollback) return release;
        return
        [
            new("Build", $"docker build --tag {image} .",
            [
                $"Cloned {service.Repository}, branch {service.Branch}",
                "[1/3] npm ci: 412 packages in 9 s",
                "[2/3] npm run build: 1.8 MB in 6 s",
                "[3/3] exported the image: 94 MB",
            ]),
            new("Push", $"docker push {image}", ["5 layers exist, 2 layers are new", "Pushed 11.4 MB"]),
            .. release,
        ];
    }
}
