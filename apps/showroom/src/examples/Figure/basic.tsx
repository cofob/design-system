import { Figure } from "@cofob/design-system-react";

export function FigureExample() {
  return (
    <Figure caption="The ridge at sunset.">
      <img
        src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23fdba74' d='M0 0h16v9H0'/><path fill='%23475569' d='m0 9 7-7 9 7'/></svg>"
        alt="A dark ridge under an orange sky"
        width={640}
        height={360}
      />
    </Figure>
  );
}
