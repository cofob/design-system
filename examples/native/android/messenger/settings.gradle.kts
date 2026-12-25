pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode = RepositoriesMode.FAIL_ON_PROJECT_REPOS
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "messenger"
include(":app")

// The design system from this repository. Remove this line in a copy of the project, and Gradle takes the published packages.
includeBuild("../../../../packages/design-system-android")
