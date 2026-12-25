import com.android.build.api.dsl.ApplicationExtension
import com.android.build.api.dsl.CommonExtension
import com.android.build.api.dsl.LibraryExtension
import org.gradle.api.Plugin
import org.gradle.api.Project
import org.gradle.api.artifacts.VersionCatalogsExtension
import org.gradle.kotlin.dsl.configure
import org.gradle.kotlin.dsl.dependencies
import org.gradle.kotlin.dsl.getByType
import org.jetbrains.kotlin.gradle.dsl.KotlinAndroidProjectExtension

/** `cofob.android-library`: a module of the design system. */
class AndroidLibraryPlugin : Plugin<Project> {
    override fun apply(project: Project) = with(project) {
        pluginManager.apply("com.android.library")
        pluginManager.apply("org.jetbrains.kotlin.plugin.compose")
        extensions.configure<LibraryExtension> {
            common()
            // The base classes of the tests of all modules.
            sourceSets.getByName("test") {
                kotlin.directories += "$rootDir/testing/kotlin"
                resources.directories += "$rootDir/testing/resources"
            }
        }
        kotlinWarningsAsErrors()
        extensions.configure<KotlinAndroidProjectExtension> { explicitApi() }
        registerAbiTasks()
        configurePublishing()
        val libs = extensions.getByType<VersionCatalogsExtension>().named("libs")
        dependencies {
            for (name in listOf("compose.ui.test", "junit", "robolectric", "roborazzi", "roborazzi.accessibility")) {
                add("testImplementation", libs.findLibrary(name).get())
            }
            add("debugImplementation", libs.findLibrary("compose.ui.test.manifest").get())
        }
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
