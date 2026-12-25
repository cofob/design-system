plugins {
    id("cofob.android-library")
}

android {
    namespace = "dev.cofob.design.markdown"
}

dependencies {
    api(project(":core"))
    implementation(libs.compose.material3)
    implementation(libs.commonmark)
    implementation(libs.commonmark.autolink)
    implementation(libs.commonmark.footnotes)
    implementation(libs.commonmark.strikethrough)
    implementation(libs.commonmark.tables)
    implementation(libs.commonmark.tasks)
}
