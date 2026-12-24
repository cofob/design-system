import { caseColors, find, keycapSets, type Configuration } from "../config/options";
import { getHalves, offsetHull, type Half, type Point } from "./layout";
import { getLegend } from "./legends";

const GAP = 46;
const CASE_EDGE = 7;

export function toPath(points: Point[]) {
  return `M${points.map(({ x, z }) => `${x.toFixed(2)} ${z.toFixed(2)}`).join("L")}Z`;
}

interface PlanDrawingProps {
  config: Configuration;
  className?: string;
}

/** The keyboard from above as an SVG. It is in the HTML file, and it stays if the browser has no WebGL. */
export function PlanDrawing({ config, className }: PlanDrawingProps) {
  const halves = getHalves(config.layout);
  const [{ width, depth }] = halves;
  const fullWidth = width * 2 + GAP + 40;
  const fullDepth = depth + 60;
  return (
    <svg
      className={className}
      viewBox={`${-fullWidth / 2} ${-fullDepth / 2} ${fullWidth} ${fullDepth}`}
      aria-hidden="true"
    >
      {halves.map((half) => (
        <HalfDrawing key={half.side} half={half} config={config} offset={(width + GAP) / 2} />
      ))}
    </svg>
  );
}

function HalfDrawing({ half, config, offset }: { half: Half; config: Configuration; offset: number }) {
  const sign = half.side === "left" ? -1 : 1;
  const set = find(keycapSets, config.keycaps);
  const caseColor = find(caseColors[config.material], config.color).hex;
  return (
    <g
      transform={`translate(${sign * offset}) rotate(${sign * -7.4}) translate(${-half.center.x} ${-half.center.z})`}
    >
      <path d={toPath(offsetHull(half.hull, CASE_EDGE))} fill={caseColor} />
      {half.keys.map((key) => {
        const accent = key.code === "Space" || key.code === "Enter";
        const letter = key.kind === "letter";
        const { main } = getLegend(key.code, config.letters);
        return (
          <g key={key.code} transform={`translate(${key.x} ${key.z}) rotate(${(key.angle * 180) / Math.PI})`}>
            <rect
              x={-8.6}
              y={-8.6}
              width={17.2}
              height={17.2}
              rx={2.4}
              fill={accent ? set.accent : letter ? set.letter : set.modifier}
            />
            {config.legends !== "none" && (
              <text
                y={main.length > 1 ? 1.2 : 2}
                textAnchor="middle"
                fontSize={main.length > 1 ? 3.4 : 6}
                fontWeight={600}
                fill={accent ? set.accentLegend : letter ? set.legend : set.modifierLegend}
              >
                {main}
              </text>
            )}
          </g>
        );
      })}
      {config.knob && half.side === "right" && (
        <circle cx={half.knob.x} cy={half.knob.z} r={7.8} fill="#b9bcc0" />
      )}
      {half.side === "left" && config.engraving && (
        <text x={half.engraving.x} y={half.engraving.z + 1.8} fontSize={5.4} fontWeight={600} opacity={0.6}>
          {config.engraving}
        </text>
      )}
    </g>
  );
}
