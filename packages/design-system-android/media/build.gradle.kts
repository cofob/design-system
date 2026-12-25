plugins {
    id("cofob.android-library")
}

android {
    namespace = "dev.cofob.design.media"
}

dependencies {
    api(project(":core"))
    api(libs.media3.exoplayer)
}
