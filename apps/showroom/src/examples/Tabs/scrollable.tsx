import { Tabs } from "@cofob/design-system-react";

const steps = [
  "Install the packages",
  "Check the types",
  "Build the styles",
  "Build the pages",
  "Run the tests",
  "Upload the files",
  "Clear the cache",
  "Send the report",
];

const tabs = [
  {
    id: "steps",
    label: "Steps",
    content: (
      <ol>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    ),
  },
  { id: "result", label: "Result", content: "All steps passed." },
];

export function TabsScrollableExample() {
  return (
    <div style={{ blockSize: "12rem" }}>
      <Tabs label="Release" items={tabs} scrollable />
    </div>
  );
}
