import { Figure, Lightbox } from "@cofob/design-system-react";

const ridge =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='1280' height='720' viewBox='0 0 16 9'><path fill='%23fdba74' d='M0 0h16v9H0'/><path fill='%23475569' d='m0 9 7-7 9 7'/></svg>";

export function LightboxFigureExample() {
  return (
    <Lightbox>
      <Figure number={1} caption="The ridge at sunset">
        <a href={ridge}>
          <img src={ridge} alt="A dark ridge under an orange sky" width={1280} height={720} loading="lazy" />
        </a>
      </Figure>
    </Lightbox>
  );
}
