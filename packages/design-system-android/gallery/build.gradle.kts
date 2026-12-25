plugins {
    id("cofob.android-application")
    id("io.github.takahirom.roborazzi")
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "dev.cofob.design.gallery"
}

tasks.withType<Test>().configureEach {
    // The comparison of a long page needs more than the default of 512 MB.
    maxHeapSize = "1g"
}

roborazzi {
    outputDir = layout.projectDirectory.dir("src/test/screenshots")
}

dependencies {
    implementation(project(":asciinema"))
    implementation(project(":core"))
    implementation(project(":markdown"))
    implementation(project(":media"))
    implementation(project(":stickers"))
    implementation(libs.activity.compose)
    implementation(libs.compose.material3)
    implementation(libs.navigation.ui)
    implementation(libs.serialization.json)
    testImplementation(libs.compose.ui.test)
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.accessibility)
    testImplementation(libs.roborazzi.compose)
    // Roborazzi needs it for WebP.
    testImplementation(libs.webp.imageio)
    debugImplementation(libs.compose.ui.test.manifest)
}
