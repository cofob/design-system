import com.android.build.api.artifact.ScopedArtifact
import com.android.build.api.variant.LibraryAndroidComponentsExtension
import com.android.build.api.variant.ScopedArtifacts
import java.util.ServiceLoader
import org.gradle.api.DefaultTask
import org.gradle.api.GradleException
import org.gradle.api.Project
import org.gradle.api.file.Directory
import org.gradle.api.file.RegularFile
import org.gradle.api.file.RegularFileProperty
import org.gradle.api.provider.ListProperty
import org.gradle.api.tasks.CacheableTask
import org.gradle.api.tasks.Classpath
import org.gradle.api.tasks.InputFile
import org.gradle.api.tasks.InputFiles
import org.gradle.api.tasks.Optional
import org.gradle.api.tasks.OutputFile
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction
import org.gradle.kotlin.dsl.getByType
import org.gradle.kotlin.dsl.register
import org.jetbrains.kotlin.abi.tools.AbiFilters
import org.jetbrains.kotlin.abi.tools.AbiTools
import org.jetbrains.kotlin.abi.tools.AbiToolsFactory

// The abiValidation of Kotlin 2.5 finds no classes when AGP compiles the Kotlin code.
// These tasks give the classes of the release variant to the same tool.

private fun abiTools(): AbiTools =
    ServiceLoader.load(AbiToolsFactory::class.java, AbiToolsFactory::class.java.classLoader).single().get()

/** Writes the public API of the module. */
@CacheableTask
abstract class DumpAbi : DefaultTask() {
    @get:Classpath
    abstract val jars: ListProperty<RegularFile>

    @get:Classpath
    abstract val directories: ListProperty<Directory>

    @get:OutputFile
    abstract val dump: RegularFileProperty

    @TaskAction
    fun run() {
        val classes = jars.get().map { it.asFile } +
            directories.get().flatMap { it.asFileTree.files }.filter { it.extension == "class" }
        val generated = setOf("**.R", "**.R$*", "**.ComposableSingletons$*")
        val text = buildString {
            abiTools().printJvmDump(this, classes, AbiFilters(emptySet(), generated, emptySet(), emptySet()))
        }
        if (text.isBlank()) throw GradleException("The module has no public API.")
        dump.get().asFile.writeText(text)
    }
}

/** Fails if the public API is not the same as in the committed file. */
abstract class CheckAbi : DefaultTask() {
    @get:InputFile
    @get:PathSensitive(PathSensitivity.NONE)
    abstract val dump: RegularFileProperty

    @get:InputFiles
    @get:Optional
    @get:PathSensitive(PathSensitivity.NONE)
    abstract val expected: RegularFileProperty

    @TaskAction
    fun run() {
        val file = expected.get().asFile
        val difference = if (file.exists()) abiTools().filesDiff(file, dump.get().asFile) else "$file does not exist."
        if (difference != null) throw GradleException("The public API changed. Run updateAbi.\n$difference")
    }
}

fun Project.registerAbiTasks() {
    val expected = layout.projectDirectory.file("api/$name.api")
    val components = extensions.getByType<LibraryAndroidComponentsExtension>()
    components.onVariants(components.selector().withBuildType("release")) { variant ->
        val dump = tasks.register<DumpAbi>("dumpAbi") {
            dump.set(layout.buildDirectory.file("abi/${project.name}.api"))
        }
        variant.artifacts.forScope(ScopedArtifacts.Scope.PROJECT)
            .use(dump)
            .toGet(ScopedArtifact.CLASSES, DumpAbi::jars, DumpAbi::directories)
        tasks.register<CheckAbi>("checkAbi") {
            group = "verification"
            description = "Compares the public API with api/${project.name}.api."
            this.dump.set(dump.flatMap { it.dump })
            this.expected.set(expected)
            mustRunAfter("updateAbi")
        }
        tasks.register("updateAbi") {
            description = "Writes the public API to api/${project.name}.api."
            val source = dump.flatMap { it.dump }
            inputs.file(source)
            outputs.file(expected)
            doLast { source.get().asFile.copyTo(expected.asFile, overwrite = true) }
        }
    }
}
