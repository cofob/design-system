package dev.cofob.examples.messenger

import android.app.Application
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.waitUntilAtLeastOneExists
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import dev.cofob.examples.messenger.data.Settings
import kotlinx.coroutines.ExperimentalCoroutinesApi
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.time.Clock
import java.time.Instant
import java.time.ZoneOffset

/** Starts the app with the first data. The other people are quiet. */
@OptIn(ExperimentalTestApi::class, ExperimentalCoroutinesApi::class)
@RunWith(RobolectricTestRunner::class)
abstract class AppTest {
    @get:Rule
    val rule = createEmptyComposeRule()

    protected val app: MessengerApp get() = ApplicationProvider.getApplicationContext<Application>() as MessengerApp

    protected fun start(settings: (Settings) -> Settings = { it }): ActivityScenario<MainActivity> {
        clock = Clock.fixed(Instant.parse("2026-07-16T14:41:00Z"), ZoneOffset.UTC)
        val scenario = ActivityScenario.launch(MainActivity::class.java)
        rule.waitUntilAtLeastOneExists(hasText("Ridge walk"), 20_000)
        val messenger = app.messenger.getCompleted()
        rule.runOnIdle { messenger.updateSettings { settings(it.copy(activity = false)) } }
        rule.waitForIdle()
        return scenario
    }
}
