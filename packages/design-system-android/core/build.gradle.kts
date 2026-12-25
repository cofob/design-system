plugins {
    id("cofob.android-library")
}

android {
    namespace = "dev.cofob.design"
}

dependencies {
    api(platform(libs.compose.bom))
    api(libs.compose.foundation)
    implementation(libs.activity.compose)
    implementation(libs.compose.material3)
    testImplementation(libs.compose.ui.test)
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.accessibility)
    debugImplementation(libs.compose.ui.test.manifest)
}
