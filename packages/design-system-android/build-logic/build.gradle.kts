plugins {
    `kotlin-dsl`
}

dependencies {
    implementation(libs.agp)
    implementation(libs.compose.compiler.plugin)
    implementation(libs.kotlin.plugin)
    implementation(libs.kotlin.abi.tools) {
        // It has its own copy of classes of the Kotlin plugin. Only native libraries need it.
        exclude(module = "kotlin-klib-abi-reader")
    }
    implementation(libs.roborazzi.plugin)
}

gradlePlugin {
    plugins {
        register("cofob.android-library") {
            id = name
            implementationClass = "AndroidLibraryPlugin"
        }
        register("cofob.android-application") {
            id = name
            implementationClass = "AndroidApplicationPlugin"
        }
    }
}
