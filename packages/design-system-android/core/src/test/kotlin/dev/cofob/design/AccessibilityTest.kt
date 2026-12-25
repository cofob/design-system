package dev.cofob.design

import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredHeight
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.text.Paragraph
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import java.time.LocalTime
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.flow.drop
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class AccessibilityTest(style: CfStyle, colorMode: CfColorMode, density: CfDensity) :
    AccessibilityStyleTest(style, colorMode, density) {
    @Test
    fun button() = check {
        CfButtonVariant.entries.forEach { variant ->
            CfSize.entries.forEach { size -> CfButton(onClick = {}, variant = variant, size = size) { Text("$variant $size") } }
        }
    }

    @Test
    fun textField() = check {
        CfSize.entries.forEach { CfTextField(TextFieldState("text"), label = "Label $it", size = it, hint = "Hint $it") }
        CfTextField(TextFieldState(), label = "Error", error = "Message", placeholder = "Placeholder")
    }

    @Test
    fun switch() = check {
        CfSize.entries.forEach { CfSwitch(it == CfSize.Md, {}, label = "Label $it", size = it, description = "Text $it") }
        CfSwitch(false, {}, label = "Error", error = "Message")
    }

    @Test
    fun iconButton() = check {
        CfButtonVariant.entries.forEach { variant ->
            Row {
                CfIconButtonSize.entries.forEach {
                    CfIconButton(onClick = {}, label = "$variant $it", variant = variant, size = it, badge = 7) { Text("B") }
                }
            }
        }
        Row { CfTone.entries.forEach { CfIconButton(onClick = {}, label = it.name, tone = it) { Text("B") } } }
        CfButtonVariant.entries.forEach { variant ->
            CfButtonGroup(
                "Group $variant",
                { CfButton(onClick = {}, variant = variant) { Text("A $variant") } },
                { CfIconButton(onClick = {}, label = "B $variant", variant = variant) { Text("B") } },
                attached = true,
            )
        }
    }

    @Test
    fun typography() = check {
        CfHeading("Heading")
        CfLink("Projects", onClick = {})
        CfLink("Authors", onClick = {}, quiet = true)
        CfHighlight("Some text", query = "text")
        CfCode("code")
        CfCopyButton("text", iconOnly = true, variant = CfButtonVariant.Ghost)
        CfThemeToggle(CfColorMode.System, {})
        CfSectionSurface.entries.forEach { surface ->
            CfSection(surface = surface, eyebrow = "Eyebrow $surface", title = "Title $surface", description = "Text $surface") {
                Text("Content $surface")
            }
        }
    }

    @Test
    fun fields() = check {
        CfSize.entries.forEach {
            CfPasswordInput(TextFieldState("text"), label = "Password $it", size = it, toggleLabel = "Show password $it")
            CfSearchField(TextFieldState("text"), label = "Search $it", size = it, clearLabel = "Clear $it")
        }
        CfTextarea(TextFieldState("text"), label = "Textarea", hint = "Hint")
    }

    @Test
    fun fieldGroups() = check {
        val name = remember { FocusRequester() }
        CfForm(summary = "Summary", errors = listOf(CfFormError("Enter the name.", name))) {
            CfFieldset("Group", description = "Description", error = "Error") {
                CfFieldLayout { CfTextField(TextFieldState("text"), label = "Side") }
            }
            CfFieldList(listOf(TextFieldState("text")), {}, { TextFieldState() }) { _, item ->
                CfTextField(item, label = "Name")
            }
        }
    }

    @Test
    fun status() = check {
        CfTone.entries.forEach { tone ->
            // Space for the touch targets of the small buttons.
            Row(Modifier.padding(vertical = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                CfBadgeVariant.entries.forEach { CfBadge("$tone $it", tone = tone, variant = it) }
                CfTag("Tag of $tone", tone = tone, onRemove = {})
            }
        }
    }

    @Test
    fun alerts() = check {
        CfTone.entries.forEach { tone ->
            CfAlert(
                Modifier.padding(vertical = 10.dp),
                title = "Alert $tone",
                tone = tone,
                onDismiss = {},
                dismissLabel = "Dismiss $tone",
            ) { Text("Text of $tone") }
        }
    }

    @Test
    fun values() = check {
        CfStatusIndicator("Operational", tone = CfTone.Success)
        CfStat("Visitors", "12,480", trend = CfTrend("6 s", CfTrendDirection.Down, CfTone.Success))
        CfDescriptionList(listOf(CfDescription("Branch", "main", detail = "Default")))
    }

    @Test
    fun content() = check {
        CfCard(onClick = {}) { Text("Reports") }
        CfEmptyState("No comments", description = "They appear here.")
        CfProgress(0.4f, label = "Upload")
        CfMeter(80f, label = "Disk")
        CfCircularProgress(0.3f, "Synchronization")
        CfTimeline(listOf(CfTimelineItem("Deployed", time = "09:04", tone = CfTone.Success)))
        CfDisclosure("Requirements", initiallyOpen = true) { Text("2 GB of memory") }
    }

    @Test
    fun pageNavigation() = check {
        CfStepper(listOf(CfStep("a", "Address"), CfStep("b", "Payment")), "b", onStepChange = {})
        CfPagination(2, 3, {})
        CfPageLinks(previous = CfPageLink("Installation") {}, next = CfPageLink("Backups") {})
        CfBreadcrumbs(listOf(CfBreadcrumb("Home") {}, CfBreadcrumb("Photos")))
    }

    @Test
    fun dialog() = check {
        CfDialog({}, title = "Rename", footer = { CfButton(onClick = {}) { Text("Save") } }) { Text("Name of the project") }
    }

    /** Without the popup, because the check of the contrast reads the pixels of the window below it. */
    @Test
    fun menu() = check {
        val groups = listOf(
            CfMenuGroup("view", "View", listOf(CfMenuItem("grid", "Grid", type = CfMenuItemType.Checkbox, checked = true))),
            CfMenuGroup("edit", items = listOf(CfMenuItem("copy", "Copy", shortcut = "mod+c"))),
            CfMenuGroup("delete", items = listOf(CfMenuItem("delete", "Delete", destructive = true))),
        )
        CofobTheme.style.renderers.MenuItems(groups, CfSize.Md, { Modifier }) {}
    }

    @Test
    fun commandPalette() = check {
        val commands = listOf(CfCommand("new", "New note", description = "Start an empty note", shortcut = "N"))
        CfCommandPalette({}, {}, groups = listOf(CfCommandGroup("a", "Actions", commands)))
    }

    @Test
    fun choice() = check {
        fun options(name: String) =
            listOf(CfOption("a", "$name one"), CfOption("b", "$name two", description = "$name text"))
        CfSize.entries.forEach {
            CfCheckbox(it == CfSize.Md, {}, label = "Checkbox $it", size = it, description = "Text $it")
            CfRadio(it == CfSize.Md, {}, label = "Radio $it", size = it)
            CfSegmentedControl(options("Segment $it"), "a", {}, label = "Segments $it", size = it)
        }
        CfToggleGroup(options("Toggle"), setOf("a"), {}, label = "Toggles")
        CfCheckboxGroup(options("Option"), setOf("a"), {}, label = "Checkboxes", error = "Error")
    }

    @Test
    fun listsAndMenus() = check {
        val options = listOf(CfOption("a", "Alpha"), CfOption("b", "Beta"))
        CfSelect(options, "a", {}, label = "Select", hint = "Hint")
        CfCombobox(options, "b", {}, label = "Combobox", clearable = true)
        CfTagsInput(listOf("first", "second"), {}, label = "Tags")
        val items = listOf(CfListboxItem("a", "First"), CfListboxItem("b", "Second", description = "Text", meta = "09:41"))
        CfListbox(items, setOf("a"), {}, label = "List")
        CfListbox(items.map { CfListboxItem(it.value, "${it.label} muted", muted = true) }, emptySet(), {}, label = "Muted")
    }

    @Test
    fun numbersAndColors() = check {
        CfSize.entries.forEach {
            CfNumberField(
                2048.0,
                {},
                label = "Number $it",
                size = it,
                unit = "kg",
                decrementLabel = "Decrease $it",
                incrementLabel = "Increase $it",
            )
            CfColorField(Color.Black, {}, label = "Color $it", size = it, pickerLabel = "Picker $it")
        }
    }

    @Test
    fun pickers() = check {
        CfSlider(40f, {}, label = "Slider", hint = "Slider hint")
        CfDateField(LocalDate.of(2026, 8, 10), {}, label = "Date", clearable = true)
        CfTimeField(LocalTime.of(9, 30), {}, label = "Time")
        CfFileUpload(
            listOf("a.log", "b.log").map { CfFile(Uri.parse("content://$it"), it, 10) },
            {},
            label = "Files",
            hint = "File hint",
            fileState = { if (it.name == "a.log") CfFileState(0.6f) else CfFileState(error = "Offline") },
            onRetry = {},
        )
    }

    /** Proves that the checks run. */
    @Test
    fun lowContrastFails() {
        val problem = assertThrows(RuntimeException::class.java) {
            check { Text("Text", color = CofobTheme.colors.border) }
        }
        assertTrue(problem.message.orEmpty(), "contrast" in problem.message.orEmpty())
    }

    @Test
    fun navigation() = check {
        val items = listOf("Home", "Inbox").mapIndexed { index, label ->
            CfNavItem(label, index == 0, { Icon(CfIcons.Search, contentDescription = null) }, badge = "3") {}
        }
        CfNavScaffold(items, Modifier.requiredHeight(200.dp), topBar = { CfNavbar({ Text("Title") }) }) {}
        CfTabNav(items.map { CfNavItem("Go to ${it.label}", it.selected) {} })
    }

    @Test
    fun sidebar() = check {
        val items = listOf("Home", "Inbox").mapIndexed { index, label -> CfNavItem(label, index == 0, badge = "3") {} }
        CfSidebar(listOf(CfSidebarGroup("a", items, "Group", collapsible = true)))
    }

    @Test
    fun tabs() = check {
        CfTabs(listOf(CfTab("a", "First") { Text("Content") }, CfTab("b", "Second") {}))
        CfTabs(listOf(CfTab("a", "Profile") { Text("Name") }, CfTab("b", "Security") {}), orientation = CfOrientation.Vertical)
    }

    @Test
    fun panels() = check {
        CfPanel(Modifier.requiredHeight(150.dp), title = "Panel", description = "Description", footer = { CfStatusBar { Text("Status") } }) {
            Text("Content")
        }
        CfActionBar({ CfButton(onClick = {}) { Text("Save") } }) { Text("Not saved") }
    }

    @Test
    fun table() = check {
        val columns = listOf(CfTableColumn<String>("Name", sortKey = "name") { Text(it) }, CfTableColumn("Size") { Text("${it.length}") })
        val selection = CfTableSelection(setOf("Ada"), {}, "All") { "Select $it" }
        CfTable(listOf("Ada", "Grace"), columns, "Members", sort = CfTableSort("name"), selection = selection)
        CfTable(emptyList(), columns, "Files", mutedHeader = true) { Text("No files") }
    }

    @Test
    fun list() = check {
        CfListVariant.entries.forEach { variant ->
            CfList(listOf(CfListItem("a", "Open $variant", "Text $variant", trailing = { Text("Value $variant") }) {}), variant = variant)
        }
    }

    @Test
    fun tree() = check {
        val hide = CfTreeAction("Hide", { Icon(CfIcons.Eye, contentDescription = null) }) {}
        val items = listOf(CfTreeItem("a", "Folder", listOf(CfTreeItem("b", "File"), CfTreeItem("c", "Other", actions = listOf(hide)))))
        CfTree(items, "Tree", state = CfTreeState(setOf("b"), setOf("a")))
    }

    @Test
    fun log() = check {
        CfLog(listOf("info", "debug", "warn", "error").map { CfLogLine(it, "Text of $it", level = it) }, "Log", query = "info")
    }

    @Test
    fun charts() = check {
        CfSparkline(listOf(1f, 2f), "Requests: up")
        CfUptimeBar(listOf(CfUptimePeriod("Monday", "Up", CfTone.Success)), "API", valueLabel = "100%")
        val points = List(4) { CfLineChartPoint(it.toDouble(), it * 2.0) }
        CfLineChart(listOf(CfLineChartSeries("Line", points)), 2.0, {}, "Chart", xLabel = "Week")
    }

    @Test
    fun calendar() = check {
        val day = LocalDate.of(2026, 7, 14)
        CfCalendar(day, {}, today = day, isDateEnabled = { it.dayOfMonth != 3 })
    }

    @Test
    fun board() = check {
        val items = listOf(CfBoardItem("1", "Tent"), CfBoardItem("2", "Dark theme", onClick = {}) { Text("Due on Monday") })
        CfBoard(listOf(CfBoardColumn("a", "Open", items), CfBoardColumn("b", "Done", emptyList())), onMove = {}, emptyLabel = "No tasks")
    }

    @Test
    fun prose() = check {
        CfProse {
            Heading("Guide")
            NumberedList { Item("First") }
            BulletList { Item("Task", checked = true) }
            Quote { Paragraph("Name the source.") }
            Code("npm ci")
            Table(listOf("save"), listOf(CfProseColumn("Command") { Text(it) }))
        }
        CfFigure(caption = "The lake", number = "1", credit = "Ada") { CfCodeBlock("npm start", language = "bash") }
    }

    @Test
    fun code() = check {
        CfCodeBlock(listOf(CfCodeFile("a.yaml", "a: 1", highlightLines = setOf(1)), CfCodeFile("b.yaml", "b: 1")), lineNumbers = true)
        val output = "\u001b[1;31m2 failed\u001b[0m \u001b]8;;https://example.com\u0007Report\u001b]8;;\u0007"
        CfTerminalCodeBlock(listOf(CfTerminalEntry("npm test --force", output)))
        val section = CfTableOfContentsItem("a", "Theme", listOf(CfTableOfContentsItem("b", "Colors")))
        CfTableOfContents(listOf(section), "b", {})
    }

    @Test
    fun posts() = check {
        val image = ColorPainter(Color.Red)
        val post = CfPost("Backups", "How I test them", "2 July", "3 July", "4 min read", listOf("server"), image, "A server")
        CfPostCard(post, {})
        CfLatestPostCard(post, {})
        CfSearchResultCard(post, {}, query = "server")
        CfMediaGrid { CfMediaGridItem(image, "A red square", caption = "Red", onClick = {}) }
    }

    @Test
    fun lightbox() = check {
        CfLightbox(List(2) { CfLightboxImage("Image $it", "Caption $it") { ColorPainter(Color.Gray) } }, 0, {})
    }

    @Test
    fun messageParts() = check {
        CfMessageQuote("Ada", "The map", onClick = {}, onRemove = {})
        CfReactions(listOf(CfReaction("up", "Thumbs up", "+", 3, selected = true), CfReaction("eyes", "Eyes", "o", 1)), onToggle = {})
        CfPoll("Day?", listOf(CfPollOption("sat", "Saturday", votes = 1), CfPollOption("sun", "Sunday")), initiallySelected = setOf("sat"))
        CfPoll("Color?", listOf(CfPollOption("green", "Green", votes = 9)), closed = true)
        CfLinkPreview("Ten walks", {}, description = "Routes", site = "walks.example")
    }

    @Test
    fun attachments() = check {
        val files = listOf(CfAttachment("1", "Plan.zip", size = 5000), CfAttachment("2", "Notes.txt", error = "No connection"))
        CfAttachmentList(files, onClick = {}, onRemove = {}, onRetry = {})
        val items = listOf(CfEmojiPickerItem("tree", "Tree", "T"), CfEmojiPickerItem("sun", "Sun", "S"))
        CfEmojiPicker(listOf(CfEmojiPickerGroup("nature", "Nature", items)), {})
    }

    @Test
    fun chat() = check {
        val messages = listOf(
            CfChatMessage("joined", "Ada", "Ada joined", variant = CfChatMessageVariant.Event),
            CfChatMessage("1", "Ada", "Hello", timestamp = "09:41"),
            CfChatMessage("2", "Jonas", "Hi", own = true, status = CfChatMessageStatus.Failed, edited = true),
        )
        CfChatThread(messages, unreadFrom = "1", typing = listOf("Ada"), onRetry = {})
        CfChatThread(messages.drop(1), selected = setOf("1"))
        CfMessageComposer(
            { true },
            state = rememberTextFieldState("Hello"),
            error = "There is no connection.",
            suggestions = listOf(CfMessageSuggestions("@", "People") { emptyList() }),
        )
    }

    @Test
    fun players() = check {
        CfAudioPlayer(SilentPlayer())
        CfAudioPlayer(SilentPlayer(), waveform = listOf(0.2f, 1f), labels = cfAudioPlayerLabels(play = "Play the message"))
        CfVideoPlayer(SilentPlayer(), "Walk", caption = "A walk")
        val labels = cfVideoPlayerLabels(play = "Play the walk", mute = "Mute the walk", fullscreen = "Show the walk")
        CfVideoPlayer(SilentPlayer().apply { position = 5.seconds }, "Walk", labels = labels)
        CfVoiceRecorder(CfVoiceRecorderStatus.Recording, 5.seconds, listOf(0.5f), {}, {})
        CfVoiceRecorder(
            CfVoiceRecorderStatus.Unavailable,
            0.seconds,
            emptyList(),
            {},
            {},
            labels = cfVoiceRecorderLabels(cancel = "Close", send = "Send it"),
        )
    }

    @Test
    fun brokenPlayers() = check {
        val player = SilentPlayer().apply { failed = true }
        CfAudioPlayer(player)
        CfVideoPlayer(player, "Walk")
    }

    @Test
    fun stickers() = check {
        for (tone in CfTone.entries) CfSticker(tone.name, tone = tone)
        CfSticker(ColorPainter(Color.Gray), "A fox")
        CfInlineEmoji(ColorPainter(Color.Gray), "fox", tint = CofobTheme.colors.text)
    }

    @Test
    fun richTextEditor() = check {
        val text = CfRichText(listOf(CfRichTextBlock(listOf(CfRichTextSpan("Text", bold = true)), CfRichTextBlockType.BulletList)))
        CfRichTextEditor(rememberCfRichTextState(text), "Note", hint = "A hint", maxLength = 100)
        CfRichTextEditor(rememberCfRichTextState(text), "Comment", error = "The comment is too short.", toolbar = null)
    }
}
