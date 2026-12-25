import com.android.build.api.dsl.LibraryExtension
import com.android.build.api.variant.LibraryAndroidComponentsExtension
import javax.inject.Inject
import org.gradle.api.DefaultTask
import org.gradle.api.Project
import org.gradle.api.file.ConfigurableFileCollection
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.file.FileSystemOperations
import org.gradle.api.provider.Property
import org.gradle.api.publish.PublishingExtension
import org.gradle.api.publish.maven.MavenPublication
import org.gradle.api.tasks.Input
import org.gradle.api.tasks.InputFiles
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction
import org.gradle.kotlin.dsl.configure
import org.gradle.kotlin.dsl.getByType
import org.gradle.kotlin.dsl.register
import org.gradle.plugins.signing.SigningExtension
import org.gradle.work.DisableCachingByDefault

private const val REPOSITORY = "https://github.com/cofob/design-system"

/** Work of others in a module. Its text is in the folder LICENSES. */
private class ThirdParty(val file: String, val license: String, val url: String, val subject: String)

private val thirdParty = mapOf(
    "core" to listOf(
        ThirdParty("OFL-1.1.txt", "SIL Open Font License 1.1", "https://openfontlicense.org/", "The font Manrope"),
        ThirdParty("Lucide-ISC.txt", "ISC License", "https://lucide.dev/license", "The icons of Lucide"),
    ),
    "asciinema" to listOf(
        ThirdParty(
            "asciinema-player-Apache-2.0.txt",
            "Apache License 2.0",
            "https://www.apache.org/licenses/LICENSE-2.0",
            "asciinema-player",
        ),
    ),
)

/** Puts the texts of the licenses into the library. */
@DisableCachingByDefault(because = "It only copies files.")
abstract class CopyLicenses : DefaultTask() {
    @get:InputFiles
    @get:PathSensitive(PathSensitivity.NAME_ONLY)
    abstract val licenses: ConfigurableFileCollection

    /** Another folder for each module, because an app has the files of all modules. */
    @get:Input
    abstract val folder: Property<String>

    @get:OutputDirectory
    abstract val output: DirectoryProperty

    @get:Inject
    abstract val files: FileSystemOperations

    @TaskAction
    fun run() {
        files.sync {
            from(licenses)
            into(output.dir(folder.map { "META-INF/licenses/$it" }))
        }
    }
}

/**
 * The publication `release`, for the local Maven repository or for the folder `build/maven`. There is no address of a
 * server here. With the property `signing.gnupg.keyName`, gpg signs the files.
 */
fun Project.configurePublishing() {
    pluginManager.apply("maven-publish")
    val others = thirdParty[name].orEmpty()
    val copyLicenses = tasks.register<CopyLicenses>("copyLicenses") {
        licenses.from("$rootDir/../../LICENSE", others.map { "$rootDir/LICENSES/${it.file}" })
        folder.set("dev.cofob.design/${project.name}")
    }
    val components = extensions.getByType<LibraryAndroidComponentsExtension>()
    components.onVariants(components.selector().withBuildType("release")) { variant ->
        variant.sources.resources?.addGeneratedSourceDirectory(copyLicenses, CopyLicenses::output)
    }
    extensions.configure<LibraryExtension> {
        publishing.singleVariant("release") {
            withSourcesJar()
            withJavadocJar()
        }
    }
    extensions.configure<PublishingExtension> {
        repositories.maven {
            name = "bundle"
            url = uri(rootProject.layout.buildDirectory.dir("maven"))
        }
        val publication = publications.register<MavenPublication>("release") {
            pom {
                name.set("$group:${project.name}")
                description.set(provider { project.description })
                url.set(REPOSITORY)
                licenses {
                    license {
                        name.set("cofob.dev License")
                        url.set("https://cofob.dev/license/")
                        comments.set("Only for non-commercial use. The text is in META-INF/licenses.")
                    }
                    for (other in others) {
                        license {
                            name.set(other.license)
                            url.set(other.url)
                            comments.set(other.subject)
                        }
                    }
                }
                developers {
                    developer {
                        id.set("cofob")
                        name.set("cofob")
                        url.set("https://cofob.dev")
                    }
                }
                scm {
                    url.set(REPOSITORY)
                    connection.set("scm:git:$REPOSITORY.git")
                    developerConnection.set("scm:git:ssh://git@github.com/cofob/design-system.git")
                }
            }
        }
        afterEvaluate { publication.configure { from(project.components.getByName("release")) } }
        if (providers.gradleProperty("signing.gnupg.keyName").isPresent) {
            pluginManager.apply("signing")
            extensions.configure<SigningExtension> {
                useGpgCmd()
                sign(publications)
            }
        }
    }
}
