plugins {
    id("cofob.android-library")
}

description = "Asciinema player of the cofob design system"

android {
    namespace = "dev.cofob.design.asciinema"
}

dependencies {
    api(project(":core"))
}
