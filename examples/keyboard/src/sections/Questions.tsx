import { Accordion, Prose, Section } from "@cofob/design-system-react";

const questions = [
  {
    id: "learn",
    heading: "How long does it take to learn the layout?",
    content:
      "Most people need one to three weeks until they type at their old speed. The columns are straight, so the first days are slow for the letters B, C, and Y. The 56-key layout keeps the number row and is the easiest start.",
  },
  {
    id: "return",
    heading: "Can I return the keyboard?",
    content:
      "Yes, in 30 days and without a reason, if it has no engraving. We pay for the parcel back from countries in Europe.",
  },
  {
    id: "later",
    heading: "Can I change the switches or the keycaps later?",
    content:
      "Yes. The switches are in sockets for three-pin and five-pin MX switches. The keycaps fit all MX stems. The key size is 1u for all keys, also for the thumb keys.",
  },
  {
    id: "systems",
    heading: "Which computers does it work with?",
    content:
      "All computers, phones, and tablets that accept a USB or Bluetooth keyboard. The keymap is in the keyboard, so it needs no driver.",
  },
  {
    id: "battery",
    heading: "How long does the battery last?",
    content:
      "About five weeks with eight hours of typing on each workday. The left half uses more power, because it talks to the computer. It charges in two hours through USB-C.",
  },
  {
    id: "wood",
    heading: "Does the wood case change with time?",
    content:
      "Walnut becomes lighter, cherry becomes darker, and ash becomes a little yellow. Use hard wax oil one time each year. A can for ten years costs about €12 in a paint shop.",
  },
];

export function Questions() {
  return (
    <Section id="questions" title="Questions" layout="side-by-side" spacing="lg">
      <Accordion
        multiple
        items={questions.map(({ content, ...item }) => ({
          ...item,
          content: (
            <Prose readableText>
              <p>{content}</p>
            </Prose>
          ),
        }))}
      />
    </Section>
  );
}
