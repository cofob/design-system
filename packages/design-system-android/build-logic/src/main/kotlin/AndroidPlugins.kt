import com.android.build.api.dsl.ApplicationExtension
import com.android.build.api.dsl.CommonExtension
import com.android.build.api.dsl.LibraryExtension
import org.gradle.api.Plugin
import org.gradle.api.Project
import org.gradle.kotlin.dsl.configure
import org.jetbrains.kotlin.gradle.dsl.KotlinAndroidProjectExtension

/** `cofob.android-library`: a module of the design system. */
class AndroidLibraryPlugin : Plugin<Project> {
    override fun apply(project: Project) = with(project) {
        pluginManager.apply("com.android.library")
        pluginManager.apply("org.jetbrains.kotlin.plugin.compose")
        extensions.configure<LibraryExtension> { common() }
        kotlinWarningsAsErrors()
        extensions.configure<KotlinAndroidProjectExtension> { explicitApi() }
        registerAbiTasks()
    }
}

/** `cofob.android-application`: an app with an optimized release build. */
class AndroidApplicationPlugin : Plugin<Project> {
    override fun apply(project: Project) = with(project) {
        pluginManager.apply("com.android.application")
        pluginManager.apply("org.jetbrains.kotlin.plugin.compose")
        extensions.configure<ApplicationExtension> {
            common()
            // The apps are only for tests.
            lint.disable += "MissingApplicationIcon"
            defaultConfig {
                targetSdk = 37
                versionCode = 1
                versionName = "0.1.0"
            }
            buildTypes.getByName("release") {
                isMinifyEnabled = true
                isShrinkResources = true
                proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            }
        }
        kotlinWarningsAsErrors()
    }
}

private fun CommonExtension.common() {
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }
    defaultConfig.minSdk = 30
    lint.warningsAsErrors = true
    testOptions.unitTests.isIncludeAndroidResources = true
}

private fun Project.kotlinWarningsAsErrors() = extensions.configure<KotlinAndroidProjectExtension> {
    compilerOptions.allWarningsAsErrors.set(true)
}
