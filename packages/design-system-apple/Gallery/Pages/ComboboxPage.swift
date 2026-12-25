import CofobDesign
import SwiftUI

struct ComboboxPage: View {
  @State private var framework: String?
  @State private var channels = ["email", "push"]
  @State private var office: String?
  @State private var city: String?
  @State private var person: String?
  @State private var country: String?
  @State private var license: String? = "mit"
  @State private var size: String? = "m"
  @State private var language: String? = "en"
  @State private var reviewers = ["ada"]
  @State private var font: String?
  @State private var text = "man"
  @State private var colors = ["rot"]
  @State private var region: String? = "eu"

  var body: some View {
    Examples(maxWidth: 400) {
      Example("Basic") {
        CfCombobox(
          "Framework", selection: $framework,
          options: [
            CfOption("Astro", value: "astro"), CfOption("React", value: "react"),
            CfOption("Svelte", value: "svelte"),
          ], placeholder: "Search frameworks")
      }
      Example("Several values") {
        CfCombobox(
          "Channels", selection: $channels,
          options: [
            CfOption("Email", value: "email"), CfOption("Push", value: "push"),
            CfOption("Slack", value: "slack"), CfOption("SMS", value: "sms"),
          ])
      }
      Example("Groups") {
        CfCombobox(
          "Office", selection: $office,
          groups: [
            CfOptionGroup(
              "Europe", options: [CfOption("Tallinn", value: "tallinn"), CfOption("Berlin", value: "berlin")]),
            CfOptionGroup(
              "Asia", options: [CfOption("Tokyo", value: "tokyo"), CfOption("Seoul", value: "seoul")]),
          ])
      }
      Example("Server search") {
        CfCombobox(
          "City", selection: $city, loadOptions: Self.findCities, placeholder: "Type the name of a city")
      }
      Example("Failed search") {
        CfCombobox(
          "Person", selection: $person, loadOptions: Self.findPeople,
          labels: CfComboboxLabels(loading: "Searching", loadError: "Search is offline. Try again later."))
      }
      Example("In a form") {
        CfCombobox(
          "Country", selection: $country,
          options: [
            CfOption("Estonia", value: "ee"), CfOption("Finland", value: "fi"),
            CfOption("Latvia", value: "lv"),
          ], hint: "Used for the invoice.", required: true)
        Button("Continue") {}.buttonStyle(.cf())
      }
      Example("Descriptions") {
        CfCombobox(
          "License", selection: $license,
          options: [
            CfOption("MIT", value: "mit", description: "Short and permissive"),
            CfOption("Apache 2.0", value: "apache", description: "Permissive with a patent grant"),
            CfOption(
              "GPL 3.0", value: "gpl", description: "Not available for this project", isDisabled: true),
          ])
      }
      Example("Clear button") {
        CfCombobox(
          "Size", selection: $size,
          options: [
            CfOption("Small", value: "s"), CfOption("Medium", value: "m"), CfOption("Large", value: "l"),
          ],
          clearable: true)
      }
      more
    }
  }

  @ViewBuilder private var more: some View {
    Example("Controlled") {
      CfCombobox(
        "Language", selection: $language,
        options: [
          CfOption("English", value: "en"), CfOption("Estonian", value: "et"),
          CfOption("Finnish", value: "fi"),
        ])
      Text("Code: \(language ?? "none")")
    }
    Example("Several values, controlled") {
      CfCombobox(
        "Reviewers", selection: $reviewers,
        options: [
          CfOption("Ada", value: "ada"), CfOption("Grace", value: "grace"), CfOption("Linus", value: "linus"),
        ])
      Text("Selected: \(reviewers.count)")
    }
    Example("Controlled text") {
      CfCombobox(
        "Font", selection: $font,
        options: [CfOption("Inter", value: "inter"), CfOption("Manrope", value: "manrope")], searchText: $text
      )
      Text("Text: \(text)")
    }
    Example("Translated") {
      CfCombobox(
        "Farben", selection: $colors,
        options: [
          CfOption("Rot", value: "rot"), CfOption("Blau", value: "blau"), CfOption("Gelb", value: "gelb"),
        ],
        clearable: true,
        labels: CfComboboxLabels(
          clear: "Löschen", noResults: "Keine Treffer", results: { "\($0) Treffer" },
          remove: { "\($0) entfernen" }, added: { "\($0) hinzugefügt" }, removed: { "\($0) entfernt" })
      )
      .environment(\.locale, Locale(identifier: "de"))
    }
    Example("With an error") {
      CfCombobox(
        "Topic", selection: $person, options: [CfOption("Design", value: "design")], error: "Choose a topic.")
    }
    Example("Disabled") {
      CfCombobox(
        "Region", selection: $region,
        options: [CfOption("Europe", value: "eu"), CfOption("North America", value: "us")]
      )
      .disabled(true)
    }
  }

  private static func findCities(_ query: String) async throws -> [CfOption<String>] {
    try await Task.sleep(for: .milliseconds(500))
    return ["Tallinn", "Tampere", "Tartu", "Turku"]
      .filter { query.isEmpty || $0.localizedStandardContains(query) }
      .map { CfOption("\($0)", value: $0) }
  }

  private struct Offline: Error {}

  private static func findPeople(_ query: String) async throws -> [CfOption<String>] {
    try await Task.sleep(for: .milliseconds(500))
    throw Offline()
  }
}
