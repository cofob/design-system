plugins {
    id("cofob.android-application")
    id("io.github.takahirom.roborazzi")
}

android {
    namespace = "dev.cofob.design.gallery"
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
    testImplementation(libs.compose.ui.test)
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    // Roborazzi needs it for WebP.
    testImplementation(libs.webp.imageio)
    debugImplementation(libs.compose.ui.test.manifest)
}
