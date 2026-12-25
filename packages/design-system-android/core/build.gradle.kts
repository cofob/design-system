plugins {
    id("cofob.android-library")
}

description = "Jetpack Compose components of the cofob design system"

android {
    namespace = "dev.cofob.design"
}

dependencies {
    api(platform(libs.compose.bom))
    api(libs.compose.foundation)
    implementation(libs.activity.compose)
    implementation(libs.compose.material3)
}
