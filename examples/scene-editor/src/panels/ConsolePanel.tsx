import { Log, Panel, TextField } from "@cofob/design-system-react";
import { useRef, useState } from "react";
import { runLine } from "../store/console";
import { useEditor } from "../store/store";

export function ConsolePanel() {
  const log = useEditor((state) => state.log);
  const output = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState("");
  /** Position in the earlier input, counted from the end. */
  const [recall, setRecall] = useState(0);

  return (
    <Panel
      padding="none"
      scrollable={false}
      footer={
        <TextField
          size="sm"
          aria-label="Console command"
          placeholder="Command, for example help"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          leading={<span aria-hidden="true">&gt;</span>}
          value={line}
          onChange={(event) => setLine(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              // The log follows its end, also if the person looked at earlier lines.
              output.current!.scrollTop = output.current!.scrollHeight;
              runLine(line);
              setLine("");
              setRecall(0);
            }
            const direction = { ArrowUp: 1, ArrowDown: -1 }[event.key];
            if (!direction) return;
            event.preventDefault();
            const inputs = log.filter(({ tone }) => tone === "input");
            const next = Math.min(inputs.length, Math.max(0, recall + direction));
            setRecall(next);
            setLine(next === 0 ? "" : inputs.at(-next)!.text);
          }}
        />
      }
    >
      <Log
        label="Console output"
        announce
        ref={output}
        lines={log.map(({ id, tone, text }) => ({
          id: String(id),
          text: tone === "input" ? `> ${text}` : text,
          ...(tone !== "output" && { tone: tone === "input" ? "muted" : "danger" }),
        }))}
      />
    </Panel>
  );
}
