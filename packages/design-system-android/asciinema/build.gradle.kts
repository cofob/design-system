plugins {
    id("cofob.android-library")
}

android {
    namespace = "dev.cofob.design.asciinema"
}

dependencies {
    api(project(":core"))
}
