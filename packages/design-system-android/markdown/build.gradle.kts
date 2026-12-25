plugins {
    id("cofob.android-library")
}

description = "Markdown for the cofob design system"

android {
    namespace = "dev.cofob.design.markdown"
}

dependencies {
    api(project(":core"))
    // Gives the published library a version for material3.
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.material3)
    implementation(libs.commonmark)
    implementation(libs.commonmark.autolink)
    implementation(libs.commonmark.footnotes)
    implementation(libs.commonmark.strikethrough)
    implementation(libs.commonmark.tables)
    implementation(libs.commonmark.tasks)
}
