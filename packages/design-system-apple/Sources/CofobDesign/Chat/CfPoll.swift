import SwiftUI

/// An answer of a `CfPoll`.
public struct CfPollOption: Identifiable, Hashable, Sendable {
  public let id: String
  public let label: String
  public let votes: Int

  /// - Parameter votes: The number of votes without the one of this person.
  public init(_ id: String, _ label: String, votes: Int = 0) {
    self.id = id
    self.label = label
    self.votes = votes
  }
}

/// The texts of a `CfPoll`.
public struct CfPollLabels: Sendable {
  let vote: LocalizedStringResource
  let change: LocalizedStringResource
  let closed: LocalizedStringResource
  let votes: @Sendable (Int) -> LocalizedStringResource

  public init(
    vote: LocalizedStringResource? = nil, change: LocalizedStringResource? = nil,
    closed: LocalizedStringResource? = nil, votes: (@Sendable (Int) -> LocalizedStringResource)? = nil
  ) {
    self.vote = vote ?? LocalizedStringResource("Vote", bundle: .cfModule)
    self.change = change ?? LocalizedStringResource("Change vote", bundle: .cfModule)
    self.closed = closed ?? LocalizedStringResource("Closed", bundle: .cfModule)
    self.votes = votes ?? { LocalizedStringResource("\($0) votes", bundle: .cfModule) }
  }
}

/// A question with answers:
///
/// ```swift
/// CfPoll("When do we meet?", options: [CfPollOption("saturday", "Saturday", votes: 4)], selection: $answers)
/// ```
///
/// The results are visible after the vote.
public struct CfPoll: View {
  let question: String
  let options: [CfPollOption]
  @Binding var selection: Set<String>
  let isMultiple: Bool
  let isClosed: Bool
  let labels: CfPollLabels

  @State private var draft: Set<String> = []
  @Environment(\.cfMetrics) private var metrics

  /// - Parameters:
  ///   - selection: The answers of this person. Empty before the vote.
  ///   - isMultiple: A person can choose several answers.
  ///   - isClosed: Shows the results, and nobody can vote.
  public init(
    _ question: String, options: [CfPollOption], selection: Binding<Set<String>>, isMultiple: Bool = false,
    isClosed: Bool = false, labels: CfPollLabels = CfPollLabels()
  ) {
    self.question = question
    self.options = options
    _selection = selection
    self.isMultiple = isMultiple
    self.isClosed = isClosed
    self.labels = labels
  }

  public var body: some View {
    let results = CfPollResults(options, selection: selection)
    VStack(alignment: .leading, spacing: metrics.space2) {
      Text(verbatim: question)
        .cfFont(\.fontMd, weight: .semibold)
        .foregroundStyle(.cf(\.textStrong))
        .accessibilityAddTraits(.isHeader)
      if hasVoted || isClosed {
        ForEach(Array(zip(options, results.shares)), id: \.0.id) { option, share in
          PollResult(
            option: option, share: share, isSelected: selection.contains(option.id), isMultiple: isMultiple)
        }
      } else {
        choices
      }
      CfInline(gap: .sm, justify: .between) {
        Text(verbatim: summary(results.total)).monospacedDigit().cfText(.sm, tone: .muted)
        if !isClosed { button }
      }
    }
    .accessibilityElement(children: .contain)
  }

  private var hasVoted: Bool { !selection.isEmpty }

  private var answer: Binding<String?> {
    Binding {
      draft.first
    } set: {
      draft = Set($0.map { [$0] } ?? [])
    }
  }

  @ViewBuilder private var choices: some View {
    if isMultiple {
      CfCheckboxGroup(
        "\(question)", selection: $draft, options: options.map { CfOption("\($0.label)", value: $0.id) },
        labelHidden: true)
    } else {
      CfRadioGroup(
        "\(question)", selection: answer, options: options.map { CfOption("\($0.label)", value: $0.id) },
        labelHidden: true)
    }
  }

  private var button: some View {
    Button {
      if hasVoted { draft = selection }
      let next = hasVoted ? [] : draft
      selection = next
      if !next.isEmpty {
        let text = summary(CfPollResults(options, selection: next).total)
        AccessibilityNotification.Announcement(text).post()
      }
    } label: {
      Text(hasVoted ? labels.change : labels.vote)
    }
    .buttonStyle(.cf(hasVoted ? .ghost : .secondary, size: .sm))
    .disabled(!hasVoted && draft.isEmpty)
  }

  private func summary(_ total: Int) -> String {
    var text = String(localized: labels.votes(total))
    if isClosed { text += " · " + String(localized: labels.closed) }
    return text
  }
}

private struct PollResult: View {
  let option: CfPollOption
  let share: Double
  let isSelected: Bool
  let isMultiple: Bool

  @Environment(\.cfMetrics) private var metrics

  var body: some View {
    HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
      Image(systemName: isMultiple ? "checkmark.square.fill" : "checkmark.circle.fill")
        .foregroundStyle(.cf(\.accent))
        .opacity(isSelected ? 1 : 0)
      VStack(alignment: .leading, spacing: metrics.space1) {
        HStack(alignment: .firstTextBaseline, spacing: metrics.space2) {
          Text(verbatim: option.label).frame(maxWidth: .infinity, alignment: .leading)
          Text(share, format: .percent.precision(.fractionLength(0)))
            .monospacedDigit()
            .cfFont(\.fontSm)
            .foregroundStyle(.cf(\.textMuted))
        }
        CfBar(fraction: share, color: \.accent)
          .scaleEffect(y: 0.5)
      }
    }
    .cfText()
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(isSelected ? .isSelected : [])
  }
}

struct CfPollResults: Equatable {
  /// All votes with the one of this person.
  let total: Int
  /// The part of each answer, from 0 to 1.
  let shares: [Double]

  init(_ options: [CfPollOption], selection: Set<String>) {
    let votes = options.map { $0.votes + (selection.contains($0.id) ? 1 : 0) }
    let total = votes.reduce(0, +)
    self.total = total
    shares = votes.map { total == 0 ? 0 : Double($0) / Double(total) }
  }
}
