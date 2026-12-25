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
}
