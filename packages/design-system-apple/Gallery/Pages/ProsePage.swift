import CofobDesign
import SwiftUI

struct ProsePage: View {
  var body: some View {
    Examples(maxWidth: .infinity) {
      Example("Basic") {
        CfProse {
          CfProseHeading("Write for the reader")
          Text("Put the result first. Link to the [sources](https://example.com/notes/sources/).")
        }
      }
      Example("Elements") {
        CfProse {
          CfProseHeading("Style guide", level: .h3)
          CfProseList {
            Text("Use short sentences.")
            Text("Mark commands as \(Text("code").cfCode()).")
          }
          CfProseList(ordered: true) {
            Text("Write the draft.")
            Text("Check the links.")
          }
          CfProseQuote { Text("Name the source of each quotation.") }
          CfProseCode("npm run build")
        }
      }
      Example("Lists") {
        CfProse {
          CfProseList(ordered: true) {
            CfProseItem {
              Text("Prepare the server.")
              CfProseList {
                Text("Install the updates.")
                Text("Open port \(Text("443").cfCode()).")
              }
            }
            Text("Start the service.")
          }
          CfProseList {
            Text("Write the draft").cfProseTask(true)
            Text("Check the links").cfProseTask(false)
          }
          CfProseDefinition("Relay", "A server that forwards the traffic.")
          CfProseDefinition("Client", "A program that connects to a relay.")
        }
      }
      Example("Table") {
        CfProse {
          CfProseTable([CfProseColumn("Command"), CfProseColumn("Key"), CfProseColumn("Result")]) {
            Text("save").cfCode()
            CfKbd("Ctrl", "S")
            Text("Saves the file")
            Text("find").cfCode()
            CfKbd("Ctrl", "F")
            Text("Opens the search")
          }
        }
      }
      Example("Figure") {
        CfProse {
          Text("The path starts at the lake.")
          CfResponsiveImage(
            SampleImage.day, label: "Two mountains", caption: "The view from the north side.",
            aspectRatio: 640 / 240
          )
          .cfProseBlock()
          CfProseDivider()
          Text("The second part is steep.")
        }
      }
      Example("Components inside") {
        CfProse {
          Text("The relay uses these settings.")
          CfDescriptionList(layout: .sideBySide(termWidth: 128), divided: true) {
            LabeledContent("Port", value: "8080")
            LabeledContent("Protocol", value: "UDP")
          }
          .cfProseBlock()
          Text("Restart it after a change.")
        }
      }
      Example("Sizes") {
        VStack(alignment: .leading, spacing: 16) {
          CfProse(size: .narrow) {
            Text(
              "Narrow: the default line length for articles. Long lines are difficult to read, so the text stops here."
            )
          }
          CfProse(size: .default) {
            Text(
              "Default: the width of the page content. Use it for articles that contain wide tables or code.")
          }
          CfProse(size: .full) {
            Text("Full: the width of the parent view. Use it when another view limits the line length.")
          }
        }
      }
      Example("Readable lines") {
        CfProse(size: .full, readableText: true) {
          Text(
            "The pump sends its data every ten seconds. The server keeps each value for one day. After that, it keeps one value for each hour, so a year of data needs less than one megabyte."
          )
          CfProseCode(
            "curl https://pump.example/values?from=2026-08-01&to=2026-08-31&step=hour&format=csv --output august.csv"
          )
        }
      }
    }
  }
}
