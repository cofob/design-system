// Puts the plugins that build-logic depends on on the class path of every module.
plugins {
    id("cofob.android-library") apply false
}

// The archive for an upload to Maven Central, see docs/OPERATIONS.md. Only the folder of this version, because
// build/maven can have older ones.
tasks.register<Zip>("centralBundle") {
    group = "publishing"
    description = "Makes build/central-bundle.zip with the signed libraries."
    subprojects { plugins.withId("maven-publish") { dependsOn(tasks.named("publishReleasePublicationToBundleRepository")) } }
    val signed = providers.gradleProperty("signing.gnupg.keyName").isPresent
    doFirst { check(signed) { "Maven Central takes only signed files. Set -Psigning.gnupg.keyName." } }
    from(layout.buildDirectory.dir("maven"))
    include("**/$version/**")
    destinationDirectory = layout.buildDirectory
    archiveFileName = "central-bundle.zip"
}
