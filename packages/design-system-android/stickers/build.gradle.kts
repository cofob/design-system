plugins {
    id("cofob.android-library")
}

description = "Animated stickers and emoji of the cofob design system"

android {
    namespace = "dev.cofob.design.stickers"
}

dependencies {
    api(project(":core"))
    implementation(libs.lottie.compose)
}
