import { EmptyState, Panel, Select } from "@cofob/design-system-react";
import { ChevronRight } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useSize } from "../parts/useSize";
import { moveKeys, niceStep, removeKeys, setEasing, type KeyGroup } from "../scene/keys";
import { easings, type Easing, type Scene, type Track } from "../scene/types";
import { select } from "../store/actions";
import { edit, getState, setState, useEditor } from "../store/store";
import { TransportBar } from "./TransportBar";

export const easingLabels: Record<Easing, string> = { smooth: "Smooth", linear: "Linear", step: "Step" };

interface Row {
  id: string;
  object: string;
  label: string;
  tracks: readonly Track[];
  frames: readonly number[];
  /** Undefined for a row of one channel. */
  expanded?: boolean;
}

const channelLabel = (channel: string) => {
  const [property, axis] = channel.split(".") as [string, string];
  return `${property[0]!.toUpperCase()}${property.slice(1)} ${axis.toUpperCase()}`;
};

function createRows(scene: Scene, isExpanded: (object: string) => boolean): Row[] {
  return scene.objects.flatMap(({ id, name }) => {
    const tracks = scene.tracks.filter(({ object }) => object === id);
    if (tracks.length === 0) return [];
    const framesOf = (list: readonly Track[]) =>
      [...new Set(list.flatMap(({ keys }) => keys.map(({ frame }) => frame)))].sort((a, b) => a - b);
    const expanded = isExpanded(id);
    const row: Row = { id, object: id, label: name, tracks, frames: framesOf(tracks), expanded };
    return [
      row,
      ...(expanded
        ? tracks.map((track) => ({
            id: `${id}:${track.channel}`,
            object: id,
            label: channelLabel(track.channel),
            tracks: [track],
            frames: framesOf([track]),
          }))
        : []),
    ];
  });
}

const position = (frame: number, length: number) => ({ insetInlineStart: `${(frame / length) * 100}%` });

function Playhead() {
  const frame = useEditor((state) => state.frame);
  const length = useEditor((state) => state.scene.length);
  return <div className="timeline__playhead" style={position(frame, length)} />;
}

function Ruler({ length }: { length: number }) {
  const frame = useEditor((state) => Math.round(state.frame));
  const [measure, { width }] = useSize();
  const step = Math.max(1, niceStep(length, Math.min(24, width / 36)));
  const ticks = Array.from({ length: Math.floor(length / step) + 1 }, (_, index) => index * step);
  const moveTo = (next: number) =>
    setState({ frame: Math.min(length, Math.max(0, Math.round(next))), playing: false });
  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect();
    moveTo(((event.clientX - box.left) / box.width) * length);
  };
  return (
    <div
      ref={measure}
      className="timeline__ruler"
      role="slider"
      aria-label="Current frame"
      aria-valuenow={frame}
      aria-valuemin={0}
      aria-valuemax={length}
      tabIndex={0}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag(event);
      }}
      onPointerMove={drag}
      onKeyDown={(event) => {
        const target = { ArrowLeft: frame - 1, ArrowRight: frame + 1, Home: 0, End: length }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        moveTo(target);
      }}
    >
      {ticks.map((tick) => (
        <span key={tick} style={position(tick, length)}>
          {tick}
        </span>
      ))}
    </div>
  );
}

interface KeysProps {
  row: Row;
  length: number;
  selected: number | null;
  onSelect: (frame: number | null) => void;
}

/** Keys of one row. The arrow keys go from key to key, and with Control they move a key. */
function Keys({ row, length, selected, onSelect }: KeysProps) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ scene: Scene; from: number; gesture: string } | null>(null);
  const tabStop = selected !== null && row.frames.includes(selected) ? selected : row.frames[0];
  const group = (frame: number): KeyGroup => ({ tracks: row.tracks, frame });
  const focus = (frame: number) =>
    requestAnimationFrame(() =>
      track.current?.querySelector<HTMLElement>(`[data-frame="${frame}"]`)?.focus(),
    );

  function move(scene: Scene, from: number, to: number, gesture: string) {
    const target = Math.min(length, Math.max(0, Math.round(to)));
    edit(`Move keys of ${row.label}`, () => moveKeys(scene, group(from), target), gesture);
    onSelect(target);
    return target;
  }

  return (
    <div
      className="timeline__track"
      role="group"
      aria-label={`Keys of ${row.label}`}
      ref={track}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const box = event.currentTarget.getBoundingClientRect();
        const { scene, from, gesture } = drag.current;
        move(scene, from, ((event.clientX - box.left) / box.width) * length, gesture);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      {row.frames.map((frame) => (
        <button
          key={frame}
          type="button"
          className="timeline__key"
          data-frame={frame}
          aria-label={`Key at frame ${frame}`}
          aria-pressed={frame === selected}
          tabIndex={frame === tabStop ? 0 : -1}
          style={position(frame, length)}
          onClick={() => {
            onSelect(frame);
            setState({ frame, playing: false });
          }}
          onPointerDown={(event) => {
            // The row keeps the pointer, because the key gets another place in the list while it moves.
            track.current!.setPointerCapture(event.pointerId);
            drag.current = { scene: getState().scene, from: frame, gesture: `drag:key${event.timeStamp}` };
            onSelect(frame);
            setState({ frame, playing: false });
          }}
          onKeyDown={(event) => {
            const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (direction && event.ctrlKey)
              focus(move(getState().scene, frame, frame + direction, `key:${row.id}`));
            else if (direction) {
              const next = row.frames[row.frames.indexOf(frame) + direction];
              if (next !== undefined) {
                onSelect(next);
                focus(next);
              }
            } else if (event.key === "Delete" || event.key === "Backspace") {
              edit(`Delete keys of ${row.label}`, (scene) => removeKeys(scene, group(frame)));
              onSelect(null);
              const next = row.frames.find((entry) => entry > frame) ?? row.frames.at(-2);
              if (next !== undefined) focus(next);
            } else return;
            event.preventDefault();
          }}
        />
      ))}
      <div
        className="timeline__catch"
        aria-hidden="true"
        onPointerDown={() => {
          onSelect(null);
          select([row.object]);
        }}
      />
    </div>
  );
}

export function TimelinePanel() {
  const scene = useEditor((state) => state.scene);
  const selection = useEditor((state) => state.selection);
  const [changed, setChanged] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [selected, setSelected] = useState<{ row: string; frame: number } | null>(null);
  const rows = useMemo(
    () => createRows(scene, (object) => changed.get(object) ?? selection.includes(object)),
    [scene, selection, changed],
  );
  const row = rows.find(({ id }) => id === selected?.row);
  const key = row?.tracks.flatMap(({ keys }) => keys).find(({ frame }) => frame === selected?.frame);

  return (
    <Panel
      padding="none"
      toolbar={
        <TransportBar>
          {row && key && (
            <Select
              size="sm"
              aria-label="Change to the next key"
              value={key.easing}
              options={easings.map((easing) => ({ value: easing, label: easingLabels[easing] }))}
              onChange={(event) => {
                const easing = event.target.value as Easing;
                edit("Change easing", (current) =>
                  setEasing(current, { tracks: row.tracks, frame: key.frame }, easing),
                );
              }}
            />
          )}
        </TransportBar>
      }
    >
      {rows.length === 0 ? (
        <EmptyState title="No keys" description="Select an object and press I to insert keys." />
      ) : (
        <div className="timeline">
          <div className="timeline__row timeline__row--ruler">
            <div className="timeline__label" />
            <div className="timeline__area">
              <Ruler length={scene.length} />
            </div>
          </div>
          {rows.map((entry) => (
            <div
              className="timeline__row"
              key={entry.id}
              data-selected={selection.includes(entry.object) || undefined}
            >
              <div className="timeline__label">
                {entry.expanded === undefined ? (
                  <span className="timeline__channel">{entry.label}</span>
                ) : (
                  <button
                    type="button"
                    aria-expanded={entry.expanded}
                    onClick={() => setChanged(new Map([...changed, [entry.object, !entry.expanded]]))}
                  >
                    <ChevronRight aria-hidden="true" />
                    <span>{entry.label}</span>
                  </button>
                )}
              </div>
              <div className="timeline__area">
                <Keys
                  row={entry}
                  length={scene.length}
                  selected={selected?.row === entry.id ? selected.frame : null}
                  onSelect={(frame) => setSelected(frame === null ? null : { row: entry.id, frame })}
                />
              </div>
            </div>
          ))}
          <div className="timeline__playhead-area" aria-hidden="true">
            <Playhead />
          </div>
        </div>
      )}
    </Panel>
  );
}
