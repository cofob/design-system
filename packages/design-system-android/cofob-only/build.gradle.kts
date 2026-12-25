import com.android.build.api.artifact.SingleArtifact

// An app that uses only the cofob style. The check makes sure that R8 removes the system renderers from it.
plugins {
    id("cofob.android-application")
}

android {
    namespace = "dev.cofob.design.cofobonly"
}

dependencies {
    implementation(project(":core"))
    implementation(libs.activity.compose)
    implementation(libs.compose.material3)
}

androidComponents {
    onVariants(selector().withBuildType("release")) { variant ->
        val mapping = variant.artifacts.get(SingleArtifact.OBFUSCATION_MAPPING_FILE)
        tasks.register("checkUnusedStyle") {
            description = "Fails if the system renderers are in the app."
            inputs.file(mapping)
            doLast {
                val classes = mapping.get().asFile.readLines().filter { it.endsWith(":") && !it.startsWith(" ") }
                check(classes.any { it.startsWith("dev.cofob.design.") }) { "The mapping has no classes of the package." }
                val found = classes.filter { it.startsWith("dev.cofob.design.System") }
                check(found.isEmpty()) { "R8 kept: $found" }
            }
        }
    }
}
