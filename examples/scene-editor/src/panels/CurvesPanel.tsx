import { EmptyState, Panel, SegmentedControl } from "@cofob/design-system-react";
import { useRef, useState } from "react";
import { ValueField } from "../parts/ValueField";
import { useSize } from "../parts/useSize";
import { sample } from "../scene/animation";
import { moveKeys, niceStep, removeKeys } from "../scene/keys";
import { properties, type Property, type Scene, type Track } from "../scene/types";
import { edit, getState, LIVE, setState, useEditor } from "../store/store";
import { TransportBar } from "./TransportBar";

const margin = { top: 12, right: 16, bottom: 22, left: 52 };
const propertyLabels: Record<Property, string> = {
  position: "Position",
  rotation: "Rotation",
  scale: "Scale",
};
const axisOf = (track: Track) => track.channel.split(".")[1]!.toUpperCase();
const valueStep = (track: Track) => (track.channel.startsWith("rotation") ? 1 : 0.05);

interface Scale {
  x: (frame: number) => number;
  y: (value: number) => number;
  frameAt: (x: number) => number;
  valueAt: (y: number) => number;
  ticks: readonly number[];
  digits: number;
}

function createScale(tracks: readonly Track[], length: number, width: number, height: number): Scale {
  const values = tracks.flatMap(({ keys }) => keys.map(({ value }) => value));
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const padding = high === low ? 1 : (high - low) * 0.12;
  const [min, max] = [low - padding, high + padding];
  const [innerWidth, innerHeight] = [width - margin.left - margin.right, height - margin.top - margin.bottom];
  const step = niceStep(max - min, Math.max(2, innerHeight / 36));
  const first = Math.ceil(min / step);
  return {
    x: (frame) => margin.left + (frame / length) * innerWidth,
    y: (value) => margin.top + ((max - value) / (max - min)) * innerHeight,
    frameAt: (x) => ((x - margin.left) / innerWidth) * length,
    valueAt: (y) => max - ((y - margin.top) / innerHeight) * (max - min),
    ticks: Array.from({ length: Math.floor(max / step) - first + 1 }, (_, index) => (first + index) * step),
    digits: Math.max(0, -Math.floor(Math.log10(step))),
  };
}

function curvePath(track: Track, scale: Scale, length: number): string {
  const step = Math.max(0.5, length / 400);
  const points: string[] = [];
  for (let frame = 0; frame <= length; frame += step)
    points.push(`${scale.x(frame).toFixed(1)},${scale.y(sample(track.keys, frame)).toFixed(1)}`);
  return `M${points.join("L")}`;
}

function Playhead({ scale, height }: { scale: Scale; height: number }) {
  const frame = useEditor((state) => state.frame);
  const x = scale.x(frame);
  return <line className="curves__playhead" x1={x} x2={x} y1={0} y2={height - margin.bottom} />;
}

interface Drag {
  scene: Scene;
  track: Track;
  from: number;
  gesture: string;
  scale: Scale;
}

function Chart({ tracks, length }: { tracks: readonly Track[]; length: number }) {
  const [measure, { width, height }] = useSize();
  const [selected, setSelected] = useState<{ channel: string; frame: number } | null>(null);
  const drag = useRef<Drag | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const scale = width > 120 && height > 60 ? createScale(tracks, length, width, height) : null;
  const selectedTrack = tracks.find(({ channel }) => channel === selected?.channel);
  const selectedKey = selectedTrack?.keys.find(({ frame }) => frame === selected?.frame);

  function move(scene: Scene, track: Track, from: number, to: number, value: number, gesture: string) {
    const frame = Math.min(length, Math.max(0, Math.round(to)));
    const rounded = Math.round(value * 1000) / 1000;
    edit(
      `Move key of ${track.channel}`,
      () => moveKeys(scene, { tracks: [track], frame: from }, frame, rounded),
      gesture,
    );
    setSelected({ channel: track.channel, frame });
    return frame;
  }

  const frameStep = Math.max(1, niceStep(length, Math.min(24, width / 48)));
  return (
    <div className="curves">
      <div className="curves__legend">
        {tracks.map((track) => (
          <span key={track.channel} data-axis={axisOf(track)}>
            {axisOf(track)}
          </span>
        ))}
        {selectedTrack && selectedKey && (
          <span className="curves__value">
            <ValueField
              aria-label={`Value of ${axisOf(selectedTrack)} at frame ${selectedKey.frame}`}
              value={selectedKey.value}
              step={valueStep(selectedTrack)}
              leading="↔"
              onChange={(value) =>
                move(getState().scene, selectedTrack, selectedKey.frame, selectedKey.frame, value, LIVE)
              }
            />
          </span>
        )}
      </div>
      <div className="curves__chart" ref={measure}>
        {scale && (
          <svg
            ref={svg}
            width={width}
            height={height}
            role="group"
            aria-label="Curves"
            onPointerMove={(event) => {
              if (!drag.current) return;
              const box = event.currentTarget.getBoundingClientRect();
              // The scale of the start stays in use. A scale that follows the key would run away from the pointer.
              const { scene, track, from, gesture, scale: start } = drag.current;
              const [x, y] = [event.clientX - box.left, event.clientY - box.top];
              move(scene, track, from, start.frameAt(x), start.valueAt(y), gesture);
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          >
            <g className="curves__grid" aria-hidden="true">
              {scale.ticks.map((tick) => (
                <g key={tick}>
                  <line x1={margin.left} x2={width - margin.right} y1={scale.y(tick)} y2={scale.y(tick)} />
                  <text x={margin.left - 8} y={scale.y(tick)} textAnchor="end" dominantBaseline="central">
                    {tick.toFixed(scale.digits)}
                  </text>
                </g>
              ))}
              {Array.from({ length: Math.floor(length / frameStep) + 1 }, (_, index) => (
                <text key={index} x={scale.x(index * frameStep)} y={height - 6} textAnchor="middle">
                  {index * frameStep}
                </text>
              ))}
            </g>
            <Playhead scale={scale} height={height} />
            {tracks.map((track) => (
              <g key={track.channel} data-axis={axisOf(track)}>
                <path d={curvePath(track, scale, length)} />
                {track.keys.map((key) => (
                  <circle
                    key={key.frame}
                    cx={scale.x(key.frame)}
                    cy={scale.y(key.value)}
                    r={5}
                    role="button"
                    tabIndex={0}
                    data-key={`${track.channel}-${key.frame}`}
                    aria-label={`${axisOf(track)} is ${key.value} at frame ${key.frame}`}
                    aria-pressed={selected?.channel === track.channel && selected.frame === key.frame}
                    onPointerDown={(event) => {
                      svg.current!.setPointerCapture(event.pointerId);
                      const { scene } = getState();
                      const gesture = `drag:curve${event.timeStamp}`;
                      drag.current = { scene, track, from: key.frame, gesture, scale };
                      setSelected({ channel: track.channel, frame: key.frame });
                    }}
                    onKeyDown={(event) => {
                      const step = valueStep(track) * (event.shiftKey ? 10 : 1);
                      const change = {
                        ArrowLeft: [-1, 0],
                        ArrowRight: [1, 0],
                        ArrowUp: [0, step],
                        ArrowDown: [0, -step],
                      }[event.key];
                      if (change) {
                        const [frames, value] = [change[0]!, change[1]!];
                        const { scene } = getState();
                        const gesture = `curve:${track.channel}`;
                        const frame = move(
                          scene,
                          track,
                          key.frame,
                          key.frame + frames,
                          key.value + value,
                          gesture,
                        );
                        requestAnimationFrame(() =>
                          svg.current
                            ?.querySelector<SVGElement>(`[data-key="${track.channel}-${frame}"]`)
                            ?.focus(),
                        );
                      } else if (event.key === "Enter" || event.key === " ") {
                        setSelected({ channel: track.channel, frame: key.frame });
                        setState({ frame: key.frame, playing: false });
                      } else if (event.key === "Delete" || event.key === "Backspace")
                        edit("Delete key", (current) =>
                          removeKeys(current, { tracks: [track], frame: key.frame }),
                        );
                      else return;
                      event.preventDefault();
                    }}
                  />
                ))}
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

/** Values of the active object over time. */
export function CurvesPanel() {
  const scene = useEditor((state) => state.scene);
  const active = useEditor((state) => state.selection.at(-1));
  const [wanted, setWanted] = useState<Property>("position");
  const tracks = scene.tracks.filter(({ object }) => object === active);
  const available = properties.filter((property) =>
    tracks.some(({ channel }) => channel.startsWith(property)),
  );
  const property = available.includes(wanted) ? wanted : available[0];
  return (
    <Panel
      padding="none"
      scrollable={false}
      toolbar={
        <TransportBar>
          {property && (
            <SegmentedControl
              size="sm"
              label="Property"
              labelHidden
              options={properties.map((value) => ({
                value,
                label: propertyLabels[value],
                disabled: !available.includes(value),
              }))}
              value={property}
              onValueChange={(value) => setWanted(value as Property)}
            />
          )}
        </TransportBar>
      }
    >
      {property ? (
        <Chart
          key={`${active}:${property}`}
          tracks={tracks.filter(({ channel }) => channel.startsWith(property))}
          length={scene.length}
        />
      ) : (
        <EmptyState
          title="No curves"
          description={
            active ? "The object has no keys. Press I to insert keys." : "Select an object with keys."
          }
        />
      )}
    </Panel>
  );
}
