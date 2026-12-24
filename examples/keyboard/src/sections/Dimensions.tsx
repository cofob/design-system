import { Figure, Grid, Section, Stack, Stat } from "@cofob/design-system-react";
import type { ReactNode } from "react";
import type { Configuration } from "../config/options";
import { getWeight } from "../config/price";
import { getHalves, offsetHull, PITCH } from "../layout/layout";
import { toPath } from "../layout/PlanDrawing";

const EDGE = 7;
const CASE_HEIGHT = 15;

export function Dimensions({ config }: { config: Configuration }) {
  const [left] = getHalves(config.layout);
  const width = left.width + 2 * EDGE;
  const depth = left.depth + 2 * EDGE;
  const capHeight = { sculpted: 8.6, uniform: 7.4, flat: 4.4 }[config.profile];
  const height = CASE_HEIGHT + 2.6 + capHeight + 2;
  const inner = height + Math.sin((config.tent * Math.PI) / 180) * width;
  return (
    <Section id="dimensions" title="Dimensions" spacing="lg">
      <Stack gap="lg">
        <Grid columns={2} minColumnWidth="20rem" gap="lg">
          <Figure caption="Left half from above. The right half is its mirror image. All values are in millimeters.">
            <PlanView config={config} width={width} depth={depth} />
          </Figure>
          <Figure
            caption={`Left half from the front with a tent angle of ${config.tent}°. All values are in millimeters.`}
          >
            <FrontView
              width={width}
              tent={config.tent}
              height={height}
              capHeight={capHeight}
              config={config}
            />
          </Figure>
        </Grid>
        <Grid columns={4} minColumnWidth="9rem">
          <Stat label="One half" value={`${Math.round(width)} × ${Math.round(depth)}`} unit="mm" />
          <Stat label="Height at the outer edge" value={height.toFixed(1)} unit="mm" />
          <Stat label="Height at the inner edge" value={inner.toFixed(1)} unit="mm" />
          <Stat label="Weight of both halves" value={getWeight(config)} unit="g" />
        </Grid>
      </Stack>
    </Section>
  );
}

interface MeasureProps {
  from: [number, number];
  to: [number, number];
  /** Distance of the dimension line from the points, to the left of the direction. */
  offset: number;
  children: ReactNode;
}

/** A dimension line with two extension lines and arrows, as in a technical drawing. */
function Measure({ from, to, offset, children }: MeasureProps) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  const end = offset + Math.sign(offset) * 2.5;
  const flipped = angle > 90 || angle <= -90;
  return (
    <g transform={`translate(${from[0]} ${from[1]}) rotate(${angle})`}>
      <path
        className="drawing__thin"
        d={`M0 ${Math.sign(offset) * 2}V${end}M${length} ${Math.sign(offset) * 2}V${end}`}
      />
      <path className="drawing__thin" d={`M0 ${offset}H${length}`} />
      <path className="drawing__arrow" d={`M0 ${offset}l4 -1.2v2.4zM${length} ${offset}l-4 -1.2v2.4z`} />
      <text
        transform={`translate(${length / 2} ${offset}) rotate(${flipped ? 180 : 0})`}
        y={-2.4}
        textAnchor="middle"
      >
        {children}
      </text>
    </g>
  );
}

function PlanView({ config, width, depth }: { config: Configuration; width: number; depth: number }) {
  const [left] = getHalves(config.layout);
  const x = left.center.x - width / 2;
  const z = left.center.z - depth / 2;
  const [first] = left.keys;
  const second = left.keys.find((key) => key.x > first.x)!;
  const space = left.keys.at(-1)!;
  return (
    <svg className="drawing" viewBox={`${x - 24} ${z - 34} ${width + 32} ${depth + 42}`} aria-hidden="true">
      <path className="drawing__line" d={toPath(offsetHull(left.hull, EDGE))} />
      <path className="drawing__thin" d={toPath(offsetHull(left.hull, 4.6))} />
      {left.keys.map((key) => (
        <g key={key.code} transform={`translate(${key.x} ${key.z}) rotate(${(key.angle * 180) / Math.PI})`}>
          <rect className="drawing__line" x={-9.05} y={-9.05} width={18.1} height={18.1} rx={1} />
          <rect className="drawing__thin" x={-6.1} y={-7} width={12.2} height={13.4} rx={1.8} />
        </g>
      ))}
      <Measure from={[x, z]} to={[x + width, z]} offset={-22}>
        {width.toFixed(1)}
      </Measure>
      <Measure from={[x, z + depth]} to={[x, z]} offset={-13}>
        {depth.toFixed(1)}
      </Measure>
      <Measure from={[first.x, first.z - 9]} to={[second.x, first.z - 9]} offset={-(first.z - 9 - z) - 7}>
        {PITCH}
      </Measure>
      <text x={space.x} y={space.z + 2.2} textAnchor="middle">
        {Math.round((space.angle * 180) / Math.PI)}°
      </text>
    </svg>
  );
}

interface FrontViewProps {
  config: Configuration;
  width: number;
  tent: number;
  height: number;
  capHeight: number;
}

function FrontView({ config, width, tent, height, capHeight }: FrontViewProps) {
  const [left] = getHalves(config.layout);
  const radians = (tent * Math.PI) / 180;
  const rise = Math.sin(radians) * width;
  const run = Math.cos(radians) * width;
  const front = left.keys.filter((key) => key.row === 3 || key.row === 4);
  const start = left.center.x - width / 2;
  const top = -CASE_HEIGHT - 2.6 - capHeight;
  return (
    <svg className="drawing" viewBox={`-24 ${-rise - 52} ${width + 32} ${rise + 76}`} aria-hidden="true">
      <line className="drawing__ground" x1={-14} x2={width + 6} y1={2} y2={2} />
      {[width * 0.07, width * 0.86].map((foot) => (
        <rect
          key={foot}
          className="drawing__line"
          x={foot * Math.cos(radians) - 5}
          y={-foot * Math.sin(radians)}
          width={10}
          height={foot * Math.sin(radians) + 2}
        />
      ))}
      <g transform={`rotate(${-tent})`}>
        <path
          className="drawing__line drawing__fill"
          d={`M1.6 0H${width - 1.6}L${width} -3V-13.4L${width - 1} -15H1L0 -13.4V-3Z`}
        />
        {front.map((key) => (
          <path
            key={key.code}
            className="drawing__line drawing__fill"
            d={`M${key.x - start - 9} ${-CASE_HEIGHT - 2.6}h18l-2.9 ${-capHeight}h-12.2z`}
          />
        ))}
      </g>
      <Measure from={[0, 2]} to={[0, top]} offset={-13}>
        {height.toFixed(1)}
      </Measure>
      <Measure from={[0, 2]} to={[run, 2]} offset={16}>
        {run.toFixed(1)}
      </Measure>
      {tent > 2 && (
        <>
          <line className="drawing__thin" x1={0} x2={74} y1={0} y2={0} />
          <path
            className="drawing__thin"
            d={`M70 0A70 70 0 0 0 ${70 * Math.cos(radians)} ${-70 * Math.sin(radians)}`}
          />
          <text x={50} y={-1.8}>
            {tent}°
          </text>
        </>
      )}
    </svg>
  );
}
