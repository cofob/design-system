import SwiftUI

/// One month with a text for each day:
///
/// ```swift
/// CfCalendar(selection: $day, details: { date in workingTime[date].map { Text($0) } })
/// ```
///
/// For a date in a form use `CfDateField`. The language and the time zone are those of the environment.
public struct CfCalendar: View {
  @Binding var selection: Date?
  let month: Binding<Date>?
  let min: Date?
  let max: Date?
  let today: Date?
  let firstDayOfWeek: Locale.Weekday?
  let isDateEnabled: (Date) -> Bool
  let details: ((Date) -> Text?)?

  @Environment(\.self) private var environment
  @Environment(\.cfMetrics) private var metrics
  @Environment(\.layoutDirection) private var direction
  @State private var ownMonth: Date
  /// The day that has the keyboard.
  @State private var active: Date?
  @FocusState private var isFocused: Bool

  /// - Parameters:
  ///   - month: A day of the month that is visible.
  ///   - initialMonth: The first month, if there is no binding. The default is the month of the selection, or of today.
  ///   - min: The first day that a person can select.
  ///   - max: The last day that a person can select.
  ///   - today: The day with the mark for today.
  ///   - firstDayOfWeek: The default is the one of the language.
  ///   - details: The text below the number of a day.
  public init(
    selection: Binding<Date?>, month: Binding<Date>? = nil, initialMonth: Date? = nil, min: Date? = nil,
    max: Date? = nil, today: Date? = nil, firstDayOfWeek: Locale.Weekday? = nil,
    isDateEnabled: @escaping (Date) -> Bool = { _ in true }, details: ((Date) -> Text?)? = nil
  ) {
    _selection = selection
    self.month = month
    self.min = min
    self.max = max
    self.today = today
    self.firstDayOfWeek = firstDayOfWeek
    self.isDateEnabled = isDateEnabled
    self.details = details
    let start = Swift.max(today ?? .now, min ?? .distantPast)
    _ownMonth = State(
      initialValue: initialMonth ?? selection.wrappedValue ?? Swift.min(start, max ?? .distantFuture))
  }

  public var body: some View {
    let days = days
    VStack(alignment: .leading, spacing: metrics.space2) {
      header(days)
      Grid(horizontalSpacing: 2, verticalSpacing: 2) {
        GridRow { weekDays(days) }
        ForEach(days.weeks.indices, id: \.self) { week in
          GridRow {
            ForEach(0..<7, id: \.self) { index in
              if let date = days.weeks[week][index] {
                day(date, days)
              } else {
                Color.clear.frame(maxWidth: .infinity, maxHeight: 0).accessibilityHidden(true)
              }
            }
          }
          .fixedSize(horizontal: false, vertical: true)
        }
      }
      .focusable()
      .focused($isFocused)
      .focusEffectDisabled()
      .onKeyPress(phases: [.down, .repeat]) { press($0) }
    }
    // Seven days that a finger can press need more space.
    .frame(
      maxWidth: details == nil
        ? Swift.max(320 * metrics.densityScale, 7 * metrics.targetSize + 12) : .infinity
    )
    .accessibilityElement(children: .contain)
    .accessibilityLabel(Text(verbatim: days.title))
  }

  private var days: CfCalendarDays {
    CfCalendarDays(
      month: month?.wrappedValue ?? ownMonth, locale: environment.locale, timeZone: environment.timeZone,
      firstDayOfWeek: firstDayOfWeek)
  }

  // MARK: Parts

  private func header(_ days: CfCalendarDays) -> some View {
    HStack(spacing: metrics.space1) {
      Text(verbatim: days.title)
        .fontWeight(.semibold)
        .foregroundStyle(.cf(\.textStrong))
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.leading, metrics.space2)
        .accessibilityAddTraits(.isHeader)
      Group {
        button(-1, days) {
          Label {
            Text("Previous month", bundle: .module)
          } icon: {
            Image(systemName: "chevron.backward")
          }
        }
        .disabled(min.map { days.start <= $0 } ?? false)
        button(1, days) {
          Label {
            Text("Next month", bundle: .module)
          } icon: {
            Image(systemName: "chevron.forward")
          }
        }
        .disabled(max.map { days.calendar.date(byAdding: .month, value: 1, to: days.start)! > $0 } ?? false)
      }
      .buttonStyle(.cfIcon(.ghost, size: .sm))
    }
    .cfFont(\.fontMd)
  }

  private func button(_ months: Int, _ days: CfCalendarDays, @ViewBuilder label: () -> some View) -> some View
  {
    Button {
      guard let next = days.calendar.date(byAdding: .month, value: months, to: days.start) else { return }
      active = nil
      show(next)
      AccessibilityNotification.Announcement(days.title(of: next)).post()
    } label: {
      label()
    }
  }

  @ViewBuilder private func weekDays(_ days: CfCalendarDays) -> some View {
    ForEach(days.weekDays, id: \.name) { day in
      Text(verbatim: day.short)
        .lineLimit(1)
        .fixedSize()
        .frame(minWidth: 0, maxWidth: .infinity, alignment: details == nil ? .center : .leading)
        .padding(.leading, details == nil ? 0 : metrics.space1_5)
        .accessibilityLabel(Text(verbatim: day.name))
    }
    .padding(.vertical, metrics.space1)
    .cfFont(\.fontXs, weight: .medium)
    .foregroundStyle(.cf(\.textMuted))
  }

  private func day(_ date: Date, _ days: CfCalendarDays) -> some View {
    let isSelected = selection.map { days.calendar.isDate($0, inSameDayAs: date) } ?? false
    let isToday = today.map { days.calendar.isDate($0, inSameDayAs: date) } ?? false
    let text = details?(date)
    return Button {
      active = date
      selection = date
    } label: {
      VStack(alignment: details == nil ? .center : .leading, spacing: metrics.space1) {
        Text(verbatim: days.number(date))
          .cfFont(\.fontSm, weight: isToday ? .bold : isSelected ? .semibold : .normal)
          .monospacedDigit()
          .overlay(alignment: .bottom) { if isToday { Rectangle().frame(height: 2).offset(y: 3) } }
        text?.cfFont(\.fontXs)
          .foregroundStyle(.cf(isEnabled(date, days) ? \.text : \.textMuted))
      }
    }
    .buttonStyle(
      CfCalendarDayStyle(
        isSelected: isSelected, isFocused: isFocused && date == current(days), hasDetails: details != nil,
        hasText: text != nil)
    )
    // The keyboard goes through the days with the arrow keys.
    .focusable(false)
    .disabled(!isEnabled(date, days))
    .accessibilityLabel(Text(verbatim: days.fullName(date)))
    .accessibilityValue(value(isToday: isToday, text: text))
    .accessibilityAddTraits(isSelected ? .isSelected : [])
  }

  private func value(isToday: Bool, text: Text?) -> Text {
    let today = isToday ? Text("Today", bundle: .module) : nil
    if let today, let text { return Text("\(today), \(text)") }
    return today ?? text ?? Text(verbatim: "")
  }

  // MARK: Rules

  private func isEnabled(_ date: Date, _ days: CfCalendarDays) -> Bool {
    clamped(date, days) == date && isDateEnabled(date)
  }

  private func clamped(_ date: Date, _ days: CfCalendarDays) -> Date {
    if let min, date < days.calendar.startOfDay(for: min) { return days.calendar.startOfDay(for: min) }
    if let max, date > max { return days.calendar.startOfDay(for: max) }
    return date
  }

  /// The day that has the keyboard, or gets it first.
  private func current(_ days: CfCalendarDays) -> Date {
    [active, selection, today].compactMap(\.self).map { days.calendar.startOfDay(for: $0) }
      .first { days.calendar.isDate($0, equalTo: days.start, toGranularity: .month) }
      ?? clamped(days.start, days)
  }

  private func show(_ date: Date) {
    if let month { month.wrappedValue = date } else { ownMonth = date }
  }

  private func press(_ press: KeyPress) -> KeyPress.Result {
    guard press.modifiers.isDisjoint(with: [.command, .option, .control]) else { return .ignored }
    let days = days
    let date = current(days)
    if press.key == .return || press.key == .space {
      guard isEnabled(date, days) else { return .handled }
      active = date
      selection = date
      return .handled
    }
    guard
      let next = days.day(
        after: press.key, with: press.modifiers, from: date, isRightToLeft: direction == .rightToLeft)
    else { return .ignored }
    let day = clamped(next, days)
    active = day
    if !days.calendar.isDate(day, equalTo: days.start, toGranularity: .month) { show(day) }
    let state = isEnabled(day, days) ? "" : ", " + String(localized: "Not available", bundle: .module)
    AccessibilityNotification.Announcement(days.fullName(day) + state).post()
    return .handled
  }
}

private struct CfCalendarDayStyle: ButtonStyle {
  let isSelected: Bool
  let isFocused: Bool
  let hasDetails: Bool
  let hasText: Bool

  @Environment(\.cfMetrics) private var metrics
  @Environment(\.isEnabled) private var isEnabled
  @State private var isHovered = false

  func makeBody(configuration: Configuration) -> some View {
    let shape = RoundedRectangle(cornerRadius: metrics.radiusMd)
    let isActive = isEnabled && (isHovered || configuration.isPressed)
    configuration.label
      .multilineTextAlignment(.leading)
      .foregroundStyle(.cf(isSelected ? \.accent : isEnabled ? \.textStrong : \.textMuted))
      .padding(hasDetails ? metrics.space1_5 : 0)
      .frame(
        minWidth: 0, maxWidth: .infinity,
        minHeight: hasDetails ? 72 * metrics.densityScale : max(metrics.controlHeightMd, metrics.targetSize),
        maxHeight: .infinity, alignment: hasDetails ? .topLeading : .center
      )
      .background(
        .cf(isSelected || isActive ? \.accentSoft : hasText && isEnabled ? \.surfaceMuted : \.transparent),
        in: shape
      )
      .overlay { if isSelected { shape.strokeBorder(.cf(\.accent), lineWidth: 2) } }
      .contentShape(shape)
      .cfFocusRing(isFocused, cornerRadius: metrics.radiusMd)
      .onHover { isHovered = $0 }
  }
}

/// The days and the texts of a month.
struct CfCalendarDays {
  let calendar: Calendar
  let start: Date
  let locale: Locale

  init(month: Date, locale: Locale, timeZone: TimeZone, firstDayOfWeek: Locale.Weekday? = nil) {
    var calendar = Calendar(identifier: .gregorian)
    calendar.locale = locale
    calendar.timeZone = timeZone
    let order: [Locale.Weekday] = [
      .sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday,
    ]
    calendar.firstWeekday = (order.firstIndex(of: firstDayOfWeek ?? locale.firstDayOfWeek) ?? 0) + 1
    self.calendar = calendar
    self.locale = locale
    start = calendar.dateInterval(of: .month, for: month)?.start ?? month
  }

  /// The weeks of the month. The days of the other months are `nil`.
  var weeks: [[Date?]] {
    let count = calendar.range(of: .day, in: .month, for: start)?.count ?? 0
    let space = (calendar.component(.weekday, from: start) - calendar.firstWeekday + 7) % 7
    let days =
      [Date?](repeating: nil, count: space)
      + (0..<count).map { calendar.date(byAdding: .day, value: $0, to: start) }
    return stride(from: 0, to: days.count, by: 7).map { index in
      let week = Array(days[index..<Swift.min(index + 7, days.count)])
      return week + [Date?](repeating: nil, count: 7 - week.count)
    }
  }

  var weekDays: [(name: String, short: String)] {
    (0..<7).map { index in
      let day = (calendar.firstWeekday - 1 + index) % 7
      return (calendar.standaloneWeekdaySymbols[day], calendar.shortStandaloneWeekdaySymbols[day])
    }
  }

  var title: String { title(of: start) }

  func title(of date: Date) -> String { text(date) { $0.month(.wide).year() } }

  func fullName(_ date: Date) -> String { text(date) { $0.weekday(.wide).day().month(.wide).year() } }

  func number(_ date: Date) -> String {
    calendar.component(.day, from: date).formatted(.number.locale(locale))
  }

  /// The day that a key moves to, or `nil` for another key.
  func day(after key: KeyEquivalent, with modifiers: EventModifiers, from date: Date, isRightToLeft: Bool)
    -> Date?
  {
    let column = (calendar.component(.weekday, from: date) - calendar.firstWeekday + 7) % 7
    let step: (unit: Calendar.Component, count: Int)
    switch key {
    case .leftArrow: step = (.day, isRightToLeft ? 1 : -1)
    case .rightArrow: step = (.day, isRightToLeft ? -1 : 1)
    case .upArrow: step = (.day, -7)
    case .downArrow: step = (.day, 7)
    case .home: step = (.day, -column)
    case .end: step = (.day, 6 - column)
    case .pageUp: step = (modifiers.contains(.shift) ? .year : .month, -1)
    case .pageDown: step = (modifiers.contains(.shift) ? .year : .month, 1)
    default: return nil
    }
    return calendar.date(byAdding: step.unit, value: step.count, to: date)
  }

  private func text(_ date: Date, _ fields: (Date.FormatStyle) -> Date.FormatStyle) -> String {
    date.formatted(fields(Date.FormatStyle(locale: locale, calendar: calendar, timeZone: calendar.timeZone)))
  }
}
