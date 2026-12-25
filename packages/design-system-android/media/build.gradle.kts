plugins {
    id("cofob.android-library")
}

description = "Audio and video of the cofob design system with Media3"

android {
    namespace = "dev.cofob.design.media"
}

dependencies {
    api(project(":core"))
    api(libs.media3.exoplayer)
}
