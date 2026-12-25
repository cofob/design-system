plugins {
    id("cofob.android-library")
}

android {
    namespace = "dev.cofob.design.stickers"
}

dependencies {
    api(project(":core"))
    implementation(libs.lottie.compose)
}
