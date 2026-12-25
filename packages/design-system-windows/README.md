# Cofob.DesignSystem.WinUI

Styles, tokens, and controls of the cofob design system for WinUI 3. It needs Windows 11 24H2 (10.0.26100), .NET 11, and
the Windows App SDK 2.7.

## Setup

Add `CfTheme` after `XamlControlsResources` in `App.xaml`:

```xml
<ResourceDictionary.MergedDictionaries>
    <XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />
    <cf:CfTheme xmlns:cf="using:Cofob.DesignSystem" Style="Cofob" Density="Compact" />
</ResourceDictionary.MergedDictionaries>
```

Call `CfTheme.Current.Register(window)` after you set the content of a window. The window then follows `ColorMode`
and `Density`.

An application without XAML extends `CfApplication`:

```csharp
sealed partial class App : CfApplication
{
    protected override void Start(LaunchActivatedEventArgs args)
    {
        var window = new Window { Content = new Button { Content = "Delete", Variant = CfVariant.Danger } };
        Theme.Register(window);
        window.Activate();
    }
}
```

## Theme

| Property    | Values                            | Change at run time                            |
| ----------- | --------------------------------- | --------------------------------------------- |
| `Style`     | `Cofob`, `System`                 | Only for controls that are created afterwards |
| `Density`   | `Comfortable`, `Compact`, `Dense` | Yes                                           |
| `ColorMode` | `System`, `Light`, `Dark`         | Yes                                           |

`System` keeps the templates of WinUI and changes the colors, the font, and the sizes. The default density is `Compact`.
`Cf.Density` sets the density of one element with its children, or of a flyout.

The theme also sets the color resources of WinUI, so controls without a style of their own get the colors. In a contrast
theme, the controls use the system colors.

## Controls

Use the controls of WinUI. A control with the prefix `Cf` is for a component that WinUI does not have. The properties in
the last column come from the class `Cf`. In C# they are also properties of the control: `button.IsLoading = true`.

| Component               | Control                              | Properties of the control                                                                                                                                         | `Cf` properties                                                               |
| ----------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `ThemeProvider`         | `CfTheme`                            | `Style`, `ColorMode`, `Density`                                                                                                                                   |                                                                               |
| `ThemeToggle`           | `CfThemeToggle`                      | `SystemLabel`, `LightLabel`, `DarkLabel`                                                                                                                          | `Size`, `IsIconOnly`                                                          |
| `AppShell`              | `TitleBar` and `NavigationView`      |                                                                                                                                                                   |                                                                               |
| `Heading`               | `TextBlock`                          |                                                                                                                                                                   | `Heading`, `HeadingSize`, `Tone`                                              |
| `Text`                  | `TextBlock`                          |                                                                                                                                                                   | `Size`, `Tone`                                                                |
| `Link`                  | `HyperlinkButton`                    | `NavigateUri`                                                                                                                                                     | `Underline`, `IsQuiet`, `IsExternal`, `Variant`, `Size`                       |
| `Code`                  | `CfCode`                             | `Text`, `Copyable`, `CopyValue`                                                                                                                                   |                                                                               |
| `Highlight`             | `TextBlock`                          | `Text`                                                                                                                                                            | `Highlight`, `IsHighlightCaseSensitive`                                       |
| `Container`             | `CfContainer`                        | `Size`                                                                                                                                                            |                                                                               |
| `Section`               | `CfSection`                          | `Title`, `Description`, `Eyebrow`, `Surface`, `Layout`                                                                                                            |                                                                               |
| `Stack`                 | `StackPanel`                         | `Spacing`                                                                                                                                                         | `Gap`                                                                         |
| `Inline`                | `CfInline`                           | `Gap`, `Align`, `Justify`, `IsWrapping`                                                                                                                           |                                                                               |
| `Grid`                  | `CfGrid`                             | `Columns`, `MinColumnWidth`, `Gap`                                                                                                                                |                                                                               |
| `Split`                 | `CfSplit`                            | `SideWidth`, `HidesNarrowSide`, `IsSideSticky`, `CfSplit.IsSide`                                                                                                  |                                                                               |
| `Separator`             | `CfSeparator`                        | `Orientation`, `IsDecorative`                                                                                                                                     |                                                                               |
| `Button`                | `Button`                             | `Content`, `IsEnabled`                                                                                                                                            | `Variant`, `Size`, `IsLoading`, `StartIcon`, `EndIcon`                        |
| `IconButton`            | `Button`                             | `Content`                                                                                                                                                         | `IsIconOnly`, `Badge`, `BadgeLabel`, `Variant`, `Size`                        |
| `ButtonGroup`           | `CfButtonGroup`                      | `Orientation`, `IsAttached`                                                                                                                                       |                                                                               |
| `Form`                  | `CfForm`                             | `Errors`, `Summary`, `Action`, `IsPending`, `Submitted`, `CfForm.IsSubmit`                                                                                        |                                                                               |
| `Field`                 | `CfField`                            | `Header`, `Description`                                                                                                                                           | `Error`, `IsRequired`                                                         |
| `Fieldset`              | `CfFieldset`                         | `Header`, `Description`                                                                                                                                           | `Error`                                                                       |
| `FieldLayout`           | `CfFieldLayout`                      | `LabelWidth`, `IsStacked`                                                                                                                                         |                                                                               |
| `FieldRow`              | `CfFieldRow`                         | `Header`, `Description`, `Action`                                                                                                                                 | `Error`                                                                       |
| `FieldList`             | `CfFieldList`                        | `ItemsSource`, `ItemTemplate`, `AddLabel`, `Max`                                                                                                                  | `Error`                                                                       |
| `TextField`             | `TextBox`                            | `Header`, `Description`, `PlaceholderText`                                                                                                                        | `Size`, `Error`, `IsRequired`, `Leading`, `Trailing`, `ShowCount`             |
| `Textarea`              | `TextBox`                            | `AcceptsReturn`                                                                                                                                                   | `Rows`, `MaxRows`, `ShowCount`, `CountLabel`                                  |
| `PasswordInput`         | `PasswordBox`                        | `Header`, `Password`                                                                                                                                              | `Size`, `Error`, `IsRequired`, `RevealLabel`                                  |
| `SearchField`           | `AutoSuggestBox`                     | `Header`, `ItemsSource`                                                                                                                                           | `Size`, `Error`                                                               |
| `DateField`             | `CalendarDatePicker`                 | `Date`, `MinDate`, `MaxDate`                                                                                                                                      | `Size`, `Error`, `IsRequired`                                                 |
| `TimeField`             | `TimePicker`                         | `SelectedTime`, `MinuteIncrement`                                                                                                                                 | `Size`, `Error`, `Description`                                                |
| `Select`                | `ComboBox`                           | `Header`, `ItemsSource`                                                                                                                                           | `Size`, `Error`, `IsRequired`                                                 |
| `Checkbox`              | `CheckBox`                           | `Content`, `IsChecked`                                                                                                                                            | `Size`, `Description`, `Error`, `IsRequired`                                  |
| `Switch`                | `ToggleSwitch`                       | `Header`, `IsOn`                                                                                                                                                  | `Size`, `Description`, `Error`                                                |
| `Radio`                 | `RadioButton`                        | `Content`, `IsChecked`                                                                                                                                            | `Size`, `Description`                                                         |
| `RadioGroup`            | `RadioButtons`                       | `Header`, `SelectedIndex`                                                                                                                                         | `Description`, `Error`                                                        |
| `Combobox`              | `CfCombobox`                         | `Options`, `LoadOptions`, `SelectedValue`, `SelectedValues`, `IsMultiple`, `IsClearable`                                                                          | `Size`, `Error`, `IsRequired`                                                 |
| `Listbox`               | `ListView` with `CfListItem`         | `SelectionMode`                                                                                                                                                   |                                                                               |
| `TagsInput`             | `CfTagsInput`                        | `Values`, `Max`, `Validate`                                                                                                                                       | `Size`, `Error`, `IsRequired`                                                 |
| `FileUpload`            | `CfFileUpload`                       | `Files`, `Accept`, `IsMultiple`, `MaxFiles`, `MaxSize`, `HasThumbnails`, `ChooseFiles`                                                                            | `Error`, `IsRequired`                                                         |
| `Slider`                | `Slider`                             | `Header`, `StepFrequency`                                                                                                                                         | `ShowValue`, `ValueFormat`, `Description`                                     |
| `SegmentedControl`      | `CfSegmentedControl`                 | `Header`, `IsHeaderVisible`, `IsFullWidth`                                                                                                                        | `Size`                                                                        |
| `ToggleGroup`           | `CfToggleGroup`                      | `Header`, `IsMultiple`                                                                                                                                            | `Size`                                                                        |
| `CheckboxGroup`         | `CfCheckboxGroup`                    | `Header`, `Description`, `Orientation`, `MinColumnWidth`                                                                                                          |                                                                               |
| `NumberField`           | `NumberBox`                          | `Value`, `Minimum`, `SmallChange`                                                                                                                                 | `Size`, `Error`, `Leading`, `Trailing`, `IsScrubEnabled`, `MaxFractionDigits` |
| `ColorField`            | `CfColorField`                       | `Value`, `ValueCommitted`, `PickerLabel`, `IsPickerOpen`                                                                                                          | `Size`, `Error`, `IsRequired`                                                 |
| `CopyButton`            | `CfCopyButton`                       | `Value`, `CopyLabel`, `CopiedLabel`, `CopyErrorLabel`                                                                                                             | `Variant`, `Size`, `IsIconOnly`                                               |
| `BlueLine`              | `CfBlueLine`                         | `IsRainbow`, `IsAnimated`                                                                                                                                         |                                                                               |
| `Spinner`               | `ProgressRing`                       | `IsActive`                                                                                                                                                        | `Size`                                                                        |
| `Badge`                 | `CfBadge`                            | `Variant`                                                                                                                                                         | `Tone`, `Size`                                                                |
| `StatusIndicator`       | `CfStatusIndicator`                  | `IsAnimated`                                                                                                                                                      | `Tone`, `Size`                                                                |
| `Tag`                   | `CfTag`                              | `IsRemovable`, `RemoveLabel`, `Removed`                                                                                                                           | `Tone`, `Size`                                                                |
| `Alert`                 | `InfoBar`                            | `Title`, `Message`, `Severity`, `IsOpen`, `IsClosable`, `IsIconVisible`                                                                                           | `Tone`                                                                        |
| `Card`                  | `CfCard`                             | `Variant`, `Inset`, `Header`, `Footer`                                                                                                                            |                                                                               |
| `EmptyState`            | `CfEmptyState`                       | `Icon`, `Title`, `Description`, `Action`                                                                                                                          |                                                                               |
| `DescriptionList`       | `CfDescriptionList`                  | `Layout`, `TermWidth`, `MinColumnWidth`, `IsDivided`, `IsEndAligned`                                                                                              |                                                                               |
| `Stat`                  | `CfStat`                             | `Label`, `Value`, `Unit`, `Description`, `Trend`, `TrendDirection`, `TrendTone`                                                                                   | `Size`                                                                        |
| `Swatch`                | `CfSwatch`                           | `Colors`                                                                                                                                                          |                                                                               |
| `FormatNumber`          | `CfFormat`                           | `Number`, `Compact`, `Currency`, `Duration`                                                                                                                       |                                                                               |
| `FormatBytes`           | `CfFormat`                           | `Bytes`                                                                                                                                                           |                                                                               |
| `RelativeTime`          | `TextBlock`                          | `Language`                                                                                                                                                        | `RelativeTime`                                                                |
| `Timeline`              | `CfTimeline`                         | `Items` with `CfTimelineItem`                                                                                                                                     | `Tone`                                                                        |
| `Kbd`                   | `CfKbd`                              | `Keys`, `Separator`, `Label`                                                                                                                                      |                                                                               |
| `Progress`              | `CfProgress`                         | `Label`, `ValueText`, `ShowValue`, `IsIndeterminate`, `IsAnimated`                                                                                                |                                                                               |
| `Meter`                 | `CfMeter`                            | `Label`, `ValueText`, `ShowValue`, `Low`, `High`, `Optimum`, `ShowThresholds`                                                                                     |                                                                               |
| `CircularProgress`      | `CfCircularProgress`                 | `Label`, `ValueText`, `ShowValue`, `IsAnimated`                                                                                                                   | `Size`                                                                        |
| `Skeleton`              | `CfSkeleton`                         | `Variant`                                                                                                                                                         |                                                                               |
| `ResponsiveImage`       | `CfImage`                            | `Source`, `DarkSource`, `Caption`, `AspectRatio`, `Stretch`                                                                                                       |                                                                               |
| `Avatar`                | `PersonPicture`                      | `Initials`, `DisplayName`, `ProfilePicture`                                                                                                                       | `Size`, `Badge`, `BadgeLabel`                                                 |
| `Panel`                 | `CfPane`                             | `Title`, `Description`, `HeadingLevel`, `Leading`, `Actions`, `Toolbar`, `Footer`, `IsScrollable`                                                                 |                                                                               |
| `StatusBar`             | `CfStatusBar`                        | `Children`, `End`                                                                                                                                                 |                                                                               |
| `ActionBar`             | `CfActionBar`                        | `Content`, `Actions`                                                                                                                                              |                                                                               |
| `Splitter`              | `CfSplitter`                         | `Panes` with `CfSplitterPane`, `Orientation`, `SizesChanged`, `SizesCommitted`                                                                                    |                                                                               |
| `Navbar`                | `CfNavbar`                           | `Brand`, `Items` with `CfNavLink`, `Actions`, `CollapseWidth`, `IsMenuOpen`, `MenuLabel`                                                                          |                                                                               |
| `Sidebar`               | `NavigationView`                     | `MenuItems`, `PaneHeader`, `PaneFooter`, `InfoBadge`                                                                                                              |                                                                               |
| `Breadcrumbs`           | `BreadcrumbBar`                      | `ItemsSource`, `ItemClicked`                                                                                                                                      |                                                                               |
| `Pagination`            | `CfPagination`                       | `Page`, `TotalPages`, `SiblingCount`, `Labels`, `PreviousLabel`, `NextLabel`, `PageLabel`, `PageChanged`                                                          |                                                                               |
| `PageLinks`             | `CfPageLinks`                        | `Children` with `CfPageLink`: `Label`, `IsNext`                                                                                                                   |                                                                               |
| `Stepper`               | `CfStepper`                          | `Children` with `CfStep`: `Description`, `HasError`. `CurrentIndex`, `Orientation`, `IsClickEnabled`                                                              |                                                                               |
| `Tabs`                  | `CfTabs`                             | `Items` with `CfTab`: `Header`. `SelectedIndex`, `Orientation`, `IsManual`, `IsScrollable`, `SyncKey`                                                             |                                                                               |
| `TabNav`                | `SelectorBar`                        | `Items`, `SelectedItem`. `Cf.ShowSelectedItem` scrolls to the selected item                                                                                       |                                                                               |
| `Dialog`                | `ContentDialog`                      | `Title`, `Content`, `PrimaryButtonText`, `CloseButtonText`. Open it with `ShowAsync(owner)`                                                                       | `Size`, `Description`, `CloseLabel`                                           |
| `ConfirmDialog`         | `CfConfirmDialog`                    | `Title`, `Action`, `FormatError`, `PrimaryButtonText`. `AskAsync(owner)` gives the answer                                                                         | `Tone`, `Size`, `Description`                                                 |
| `Drawer`                | `CfDrawer`                           | `Side`, `Title`, `Content`, `PrimaryButtonText`. Open it with `ShowAsync(owner)`                                                                                  | `Description`, `CloseLabel`                                                   |
| `Popover`               | `Flyout`                             | `Content`, `Placement`, `IsOpen`                                                                                                                                  | `Density`                                                                     |
| `DropdownMenu`          | `DropDownButton` and `MenuFlyout`    | `Items`, `KeyboardAcceleratorTextOverride`. `CfMenuHeader` is the label of a group                                                                                | `Size`, `Density`. `Tone` on an item                                          |
| `ContextMenu`           | `ContextFlyout` with `MenuFlyout`    | `Items`, `ShowAt`                                                                                                                                                 | `Size`, `Density`. `Tone` on an item                                          |
| `MenuBar`               | `MenuBar`                            | `Items` with `MenuBarItem`                                                                                                                                        | `Size`                                                                        |
| `Tooltip`               | `ToolTipService`                     | `ToolTip`, `Placement`                                                                                                                                            |                                                                               |
| `ToastProvider`         | `CfToasts`                           | `Show`, `ShowTask`, `Close`, `DefaultDuration`, `Limit`. `CfToast` has `Title`, `Description`, `Tone`, `ActionLabel`, `Action`, `Duration`, `IsPending`           |                                                                               |
| `ToastViewport`         | `CfToastViewport`                    | `Toasts`, `Position`, `Label`, `CloseLabel`                                                                                                                       |                                                                               |
| `CommandPalette`        | `CfCommandPalette`                   | `Groups`, `Search`, `CommandChosen`, `Label`, `Placeholder`, `EmptyLabel`. Open it with `ShowAsync(owner)`                                                        | `CloseLabel`                                                                  |
| `Accordion`             | `CfAccordion` with `Expander`        | `IsMultiple`                                                                                                                                                      |                                                                               |
| `Disclosure`            | `Expander`                           | `Header`, `Content`, `IsExpanded`                                                                                                                                 |                                                                               |
| `Table`                 | `CfTable`                            | `ItemsSource`, `Columns` with `CfTableColumn`, `IsStriped`, `IsHeaderMuted`, `MinTableWidth`, `CurrentItem`, `CanResizeColumns`, `ItemClick`                      |                                                                               |
| `TableSortHeader`       | `CfTableColumn`                      | `CanSort`, `SortBy`. On the table: `Sort`, `SortChanged`                                                                                                          |                                                                               |
| `TableSelection`        | `CfTable`                            | `SelectionMode`, `SelectedItems`, `CanSelect`, `SelectionChanged`                                                                                                 |                                                                               |
| `TableCheckbox`         | `CfTable`                            | `SelectionMode="Multiple"` adds the column with the checkboxes                                                                                                    |                                                                               |
| `TableSkeleton`         | `CfTable`                            | `IsLoading`, `LoadingRows`                                                                                                                                        |                                                                               |
| `TableEmpty`            | `CfTable`                            | `Empty`                                                                                                                                                           |                                                                               |
| `List`                  | `ListView` with `CfListItem`         | `Label`, `Description`, `Meta`, `MetaIcon`, `Leading`, `Trailing`, `Highlight`                                                                                    | `ListVariant`                                                                 |
| `Tree`                  | `TreeView` with `CfListItem`         | `HidesTrailing`, `IsMuted`, `IsRenaming`, `Renamed`. `MoveSelected` moves the selected item                                                                       |                                                                               |
| `Log`                   | `CfLog`                              | `Lines` with `CfLogLine`, `Query`, `TimeZone`, `IsAnnounced`, `ScrollToEnd`                                                                                       |                                                                               |
| `Prose`                 | `CfProse`                            | `Size`, `IsTextReadable`, `IsNote`. For the text, `CfProseText`, `CfProseList`, `CfProseQuote`, `CfProseCode`, `CfProseTable`, `CfProseDefinition`                |                                                                               |
| `CodeBlock`             | `CfCodeBlock`                        | `Code`, `LanguageName`, `Title`, `Files`, `ShowLineNumbers`, `HighlightLines`, `Highlighter`, `ShowLanguage`, `IsCopyable`                                        |                                                                               |
| `Markdown`              | `CfMarkdown`                         | `Source`, `Size`, `IsInline`, `Features`, `Html`, `Components`, `Highlighter`, `OpenLink`, `LinkProtocols`, `ImageProtocols`, `Headings`                          |                                                                               |
| `TerminalCodeBlock`     | `CfTerminalCodeBlock`                | `Entries` with `CfTerminalEntry`, `Label`, `Prompt`, `OutputLabel`, `IsCopyable`, labels, `ResetAfter`                                                            |                                                                               |
| `TableOfContents`       | `CfTableOfContents`                  | `Items` with `CfTableOfContentsItem`, `Label`, `ActiveItem`, `Refresh`                                                                                            |                                                                               |
| `InlineEmoji`           | `CfInlineEmoji`                      | `Source`, `IsRepainted`, `FontSize`. In a `RichTextBlock` or next to a `TextBlock`                                                                                |                                                                               |
| `Figure`                | `CfFigure`                           | `Caption`, `Number`, `Label`, `Credit`, `CaptionPosition`                                                                                                         |                                                                               |
| `PostCard`              | `CfPostCard`                         | `Post` with `CfPost`, `PublishedLabel`, `UpdatedLabel`                                                                                                            |                                                                               |
| `LatestPostCard`        | `CfLatestPostCard`                   | `Post`, `Eyebrow`, `ReadLabel`, `PublishedLabel`, `UpdatedLabel`                                                                                                  |                                                                               |
| `SearchResultCard`      | `CfSearchResultCard`                 | `Post`, `Query`, `PublishedLabel`, `UpdatedLabel`                                                                                                                 |                                                                               |
| `Board`                 | `CfBoard`                            | `Columns` with `CfBoardColumn` and `CfBoardItem`, `ItemTemplate`, `CanMoveItems`, `ItemMoved`, `MoveItem`, `ItemClick`, `EmptyText`, `HeadingLevel`               |                                                                               |
| `Calendar`              | `CfCalendar`                         | `Value`, `Month`, `MinDate`, `MaxDate`, `Today`, `IsDateEnabled`, `DayContent`, `FirstDayOfWeek`, `Culture`                                                       |                                                                               |
| `Sparkline`             | `CfSparkline`                        | `Values`, where `NaN` is a gap, `Label`, `Minimum`, `Maximum`, `HasArea`                                                                                          | `Cf.Tone`                                                                     |
| `LineChart`             | `CfLineChart`                        | `Series`, `References`, `XType`, `XLabel`, `YLabel`, `FormatX`, `FormatY`, `Cursor`, `CursorMode`, `ShowLineLabels`                                               |                                                                               |
| `UptimeBar`             | `CfUptimeBar`                        | `Periods` with `CfUptimePeriod`, `Label`, `ValueText`, `Summary`                                                                                                  |                                                                               |
| `MediaGrid`             | `CfMediaGrid` with `CfMediaGridItem` | `Variant`, `MinTileWidth`; an item has `Source` or `Content`, `Caption`, `IsClickEnabled`                                                                         |                                                                               |
| `Lightbox`              | `CfLightbox`                         | `Images` with `CfLightboxImage`, `Index`, `IndexChanged`, `Label`, `PreviousLabel`, `NextLabel`; open it with `ShowAsync`                                         | `Cf.CloseLabel`                                                               |
| `LinkPreview`           | `CfLinkPreview`                      | `Title`, `Description`, `Site`, `Source`, `NavigateUri`, `Click`                                                                                                  |                                                                               |
| `AttachmentList`        | `CfAttachmentList`                   | `Items` with `CfAttachment`, `Label`, `ItemClick`, `RemoveRequested`, `RetryRequested`                                                                            |                                                                               |
| `ChatThread`            | `CfChatThread` with `CfChatMessage`  | `Messages`, `Label`, `Authors`, `UnreadFrom`, `SelectedIds`, `Typing`, `HasOlder`, `HasNewer`, `Actions`, `MessageFlyout`, `Labels`, `ScrollToEnd`, `ShowMessage` |                                                                               |
| `MessageComposer`       | `CfMessageComposer`                  | `Value`, `Send`, `IsPending`, `Error`, `Header`, `Actions`, `Suggestions`, `HasFormatting`, `MaxLength`, `FilesReceived`, `InsertText`, `ToggleTextMark`          |                                                                               |
| `MessageQuote`          | `CfMessageQuote`                     | `Author`, `Text`, `Leading`, `Click`, `RemoveRequested`, `RemoveLabel`                                                                                            |                                                                               |
| `Reactions`             | `CfReactions`                        | `Items` with `CfReaction`, `Label`, `Content`, `Toggled`                                                                                                          |                                                                               |
| `Poll`                  | `CfPoll`                             | `Question`, `Options` with `CfPollOption`, `Value`, `ValueChanged`, `IsMultiple`, `IsClosed`, labels                                                              |                                                                               |
| `EmojiPicker`           | `CfEmojiPicker`                      | `Groups` with `CfEmojiGroup` and `CfEmoji`, `ItemClick`, `SearchLabel`, `EmptyLabel`                                                                              |                                                                               |
| `Sticker`               | `CfSticker`                          | `Content` or `Source`, `Angle`                                                                                                                                    | `Cf.Tone`                                                                     |
| `AnimatedSticker`       | `CfAnimatedSticker`                  | `Source`, `FirstFrameSource`, `Playback`, `Placeholder`                                                                                                           |                                                                               |
| `AnimatedEmoji`         | `CfAnimatedEmoji`                    | `Source`, `FirstFrameSource`, `Playback`, `IsRepainted`, `FontSize`                                                                                               |                                                                               |
| `AnimatedStickerToggle` | `ToggleSwitch`                       | `Header`, `IsOn`                                                                                                                                                  | `CfAnimatedStickers.IsSwitch`                                                 |
| `AudioPlayer`           | `CfAudioPlayer`                      | `Source`, `Waveform`, `DurationHint`, `Position`, `IsPlaying`, `Play`, `Pause`, `Seek`, `Ended`, `Labels`, `Player`                                               |                                                                               |
| `VideoPlayer`           | `CfVideoPlayer`                      | `Source`, `Caption`, `Poster`, `Subtitles`, `AspectRatio`, `IsMuted`, `IsLooping`, `ToggleFullScreen`, and the members of `CfAudioPlayer`                         |                                                                               |
| `VoiceRecorder`         | `CfVoiceRecorder`                    | `Status`, `Duration`, `Levels`, `Send`, `Cancel`, labels                                                                                                          |                                                                               |
| `AsciinemaPlayer`       | `CfAsciinemaPlayer`                  | `Recording` or `Load`, `Options`, `Label`, `Status`, `ErrorMessage`, `Play`, `Pause`, `Seek`, `SeekToEnd`, `FallbackClick`                                        |                                                                               |
| `RichTextEditor`        | `CfRichTextEditor`                   | `Value`, `Header`, `Description`, `Formats`, `Tools`, `Actions`, `MaxLength`, `Insert`, `Toggle`, `ToHtml`, `ValueChanged`, `Labels`                              | `Cf.Size`, `Cf.Error`, `Cf.IsRequired`                                        |

While `IsLoading` is true, do not set `IsEnabled`. In the style `System`, `Size` changes only the text of a switch.

`slider.OnCommit(save)` and `numberBox.OnCommit(save)` call `save` once at the end of a change, for example after a drag.

Open dialogs with `Cf.ShowAsync(dialog, owner)`, in C# `dialog.ShowAsync(button)`, and not with the `ShowAsync` of WinUI. It
sets the window, the color mode, the density, and the direction, and returns the focus. A window shows one dialog at a time.
Set `CfForm.IsSubmit` on a dialog whose content is a `CfForm`: the primary button then submits the form, and the dialog stays
open while a required field is empty. `Action` of the form sends the values: the button shows that it runs, and the dialog
closes if the result is true.
Put `CfToastViewport` over the other content of the window. An open dialog covers it.

A table, a log, and a tree create only the rows on the screen. Give a long table a `Height` or a `MaxHeight`, and do not put
it in a `StackPanel` or a `ScrollViewer`. `Cf.ListVariant` sets the lines of a `ListView`.

XAML reads `2.35` as `2.3499999`. Set `Cf.MaxFractionDigits` on a `NumberBox` with decimals.

`CfMarkdown` is in the package `Cofob.DesignSystem.WinUI.Markdown`. It uses [Markdig](https://github.com/xoofx/markdig), whose
license is in `LICENSES/BSD-2-Clause-markdig.txt`. HTML in the text is never rendered. The server of an image sees the reader, so
turn off `Images` for a text of a person who is not trusted, or load them yourself with `Components.Image`.

A person can always move the focus to a message of `CfChatThread` with the arrow keys. A bubble has no shadow. Use `Messages`
with a list that tells its changes, such as `ObservableCollection`. The thread keeps its position when older messages come in.

`CfAnimatedSticker`, `CfAnimatedEmoji`, and `CfAnimatedStickers` are in the package `Cofob.DesignSystem.WinUI.Stickers`. It uses
[SkiaSharp](https://github.com/mono/SkiaSharp), whose licenses are in `LICENSES/MIT-skiasharp.txt` and
`LICENSES/NOTICES-skiasharp.txt`. It adds a file of 13 MB to the application. `Source` is a TGS file or an animated WebP
file. WebM files do not play, because Windows shows them without the transparent background.

The files come over HTTPS and stay in the folder `cofob-stickers` of the local application data, at most 64 MB. Set
`CfAnimatedStickers.Load` to use your own HTTP client. The setting `CfAnimatedStickers.IsEnabled` is for the whole application.
Save it, and set it again at the start:

```csharp
CfAnimatedStickers.IsEnabled = settings.PlaysStickers;
CfAnimatedStickers.IsEnabledChanged += (_, _) => settings.PlaysStickers = CfAnimatedStickers.IsEnabled;
```

`CfAudioPlayer` and `CfVideoPlayer` play what Windows can play. MP4 with H.264 and AAC works on each computer, but WebM may not.
Without `DurationHint`, a player loads its file at once to show the length. Set `Player` to use your own `ICfMediaPlayer`.

`CfVoiceRecorder` does not use the microphone. The application records and gives it `Status`, `Duration`, and `Levels`.

`CfAsciinemaPlayer` is in the package `Cofob.DesignSystem.WinUI.Asciinema`. It shows the
[asciinema player](https://github.com/asciinema/asciinema-player), whose license is in `LICENSES/asciinema-player-Apache-2.0.txt`,
in a WebView2 without access to the network and to files. Windows 11 has WebView2. Without it, the player shows its error, and
`ErrorMessage` has the reason. Its data is in the folder `cofob-asciinema` of the local application data, see
`CfAsciinemaPlayer.DataFolder`.

`CfRichTextEditor` is in the package `Cofob.DesignSystem.WinUI.Markdown`. Its value is Markdown. Of quotes, code blocks, tables,
images, and lists in lists, only the text stays, so do not use it for Markdown that has them. `ValueChanged` comes once after
several quick changes. `Value` always has the last one.

The values of the theme resources come from WinUI, and some templates are changed copies of templates of WinUI. Its
license is in `LICENSES/MIT-microsoft-ui-xaml.txt`.

Complete apps are in [`examples/native/windows`](../../examples/native/windows).

## Development

```sh
dotnet build Cofob.DesignSystem.slnx -c Release
dotnet test --solution Cofob.DesignSystem.slnx -c Release
dotnet run --project gallery -c Release
```

The gallery is an app with the documentation, all components, and their examples. The texts come from
`gallery/Assets/docs.json`, which `npm run docs:native` writes. Without this file, the gallery shows only the examples.
It opens at the last page.

The tests open the gallery outside the screen and mostly without the documentation. They use no mouse, and only one test, which
runs on the GitHub runner, uses the keyboard. On the GitHub runner
the screenshot test compares with `tests/UI/Baselines`. On another computer it only looks for empty pictures, because the
text is a little different there. Take new baselines only from the folder `baselines` in the artifact of the GitHub job, and run
`oxipng -o 4 --strip safe` on them. `PageNames.Baselines` selects the pictures, because Git keeps each one forever.

Do not call `ItemsView.StartBringItemIntoView` for an item outside the visible part before the first scroll is done. On a busy
computer it can stay in an endless loop, and the application does not answer. `Cf.ShowSelectedItem` had this defect and now
scrolls the view itself. The gallery stopped once at the pages `Dialog`, `ConfirmDialog`, and `TabNav`, probably for the same
reason. After a timeout, the UI tests save `gallery-<id>.dmp` next to the pictures.

To test the package without the project:

```sh
dotnet pack src/Cofob.DesignSystem.WinUI -c Release -o artifacts -p:Version=0.0.0-test
dotnet pack src/Cofob.DesignSystem.WinUI.Asciinema -c Release -o artifacts -p:Version=0.0.0-test
dotnet pack src/Cofob.DesignSystem.WinUI.Markdown -c Release -o artifacts -p:Version=0.0.0-test
dotnet pack src/Cofob.DesignSystem.WinUI.Stickers -c Release -o artifacts -p:Version=0.0.0-test
dotnet run --project tests/Package -c Release -p:CfPackageVersion=0.0.0-test
```

`tools/native-tokens` generates `Tokens.xaml`, `SystemColors.xaml`, and the density files. After an update of the
Windows App SDK, run `node tools/native-tokens/windows/read-winui.mjs [NuGet folder]` and then
`node tools/native-tokens/generate.mjs`.
