package dev.cofob.examples.admin.server

import dev.cofob.examples.admin.data.DeploymentStep
import dev.cofob.examples.admin.data.Service

/** Output of the last step without the variable `DATABASE_URL`. */
val missingDatabase = listOf("error: DATABASE_URL is not set", "The release was stopped")

/** The four steps of a deployment with their full output. */
fun createSteps(service: Service, version: Int, rollback: Boolean): List<DeploymentStep> {
    val image = "registry.example.com/${service.id}:$version"
    val steps = listOf(
        DeploymentStep(
            "Build",
            "docker build --tag $image .",
            listOf(
                "Cloned ${service.repository}, branch ${service.branch}",
                "[1/3] npm ci: 412 packages in 9 s",
                "[2/3] npm run build: 1.8 MB in 6 s",
                "[3/3] exported the image: 94 MB",
            ),
        ),
        DeploymentStep("Push", "docker push $image", listOf("5 layers exist, 2 layers are new", "Pushed 11.4 MB")),
        DeploymentStep(
            "Release",
            "berth release ${service.id} --version $version",
            (1..service.instances).map { "Instance $it of ${service.instances}: started in ${service.region}" },
        ),
        DeploymentStep(
            "Check",
            "berth check ${service.id}",
            listOf(
                "Found all variables",
                if (service.healthPath.isEmpty()) "The process answers" else "GET ${service.healthPath}: 200 in 18 ms",
                "Version $version is live",
            ),
        ),
    )
    // A rollback uses an image that exists already.
    return if (rollback) steps.drop(2) else steps
}
