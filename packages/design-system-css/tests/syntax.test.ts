import { describe, expect, it } from "vitest";
import { tokenizeBashCommand } from "../src/index.js";

describe("Bash syntax presentation", () => {
  it("preserves the command exactly while classifying useful shell tokens", () => {
    const command = 'FOO="hello world" npm run build -- --mode production && echo "$FOO" # done';
    const tokens = tokenizeBashCommand(command);

    expect(tokens.map((token) => token.value).join("")).toBe(command);
    expect(tokens).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "variable", value: "FOO=" }),
        expect.objectContaining({ kind: "string", value: '"hello world"' }),
        expect.objectContaining({ kind: "command", value: "npm" }),
        expect.objectContaining({ kind: "option", value: "--mode" }),
        expect.objectContaining({ kind: "operator", value: "&&" }),
        expect.objectContaining({ kind: "command", value: "echo" }),
        expect.objectContaining({ kind: "comment", value: "# done" }),
      ]),
    );
  });

  it("recognizes a command after common prefixes and pipes", () => {
    const command = "sudo rg --files | head -n 3";
    const tokens = tokenizeBashCommand(command);
    const commands = tokens.filter((token) => token.kind === "command").map((token) => token.value);

    expect(commands).toEqual(["sudo", "rg", "head"]);
    expect(tokens.map((token) => token.value).join("")).toBe(command);
  });

  const commandsIn = (source: string) =>
    tokenizeBashCommand(source)
      .filter((token) => token.kind === "command")
      .map((token) => token.value);

  it("does not mistake redirections, continuations, or assignments for commands", () => {
    expect(commandsIn("npm test 2>&1 | tee log")).toEqual(["npm", "tee"]);
    expect(commandsIn("docker run \\\n  --rm \\\n  alpine")).toEqual(["docker"]);
    expect(commandsIn("FOO=$BAR npm run build")).toEqual(["npm"]);
    expect(commandsIn("npm install\nnpm test")).toEqual(["npm", "npm"]);
  });

  it("keeps escaped quotes and nested expansions from swallowing the rest of the command", () => {
    const escaped = tokenizeBashCommand('echo \\"hi\\" | grep hi');
    expect(escaped.filter((token) => token.kind === "string")).toEqual([]);
    expect(commandsIn('echo \\"hi\\" | grep hi')).toEqual(["echo", "grep"]);
    expect(tokenizeBashCommand("echo ${A:-${B}}").at(-1)).toEqual({
      kind: "variable",
      value: "${A:-${B}}",
    });
  });

  it.each(['echo "unterminated', "echo 'x", "echo ${x", "echo $(x", "echo \\", "\\\r\n", "$", "<<<;;&>>"])(
    "preserves malformed source %j exactly",
    (source) => {
      expect(
        tokenizeBashCommand(source)
          .map((token) => token.value)
          .join(""),
      ).toBe(source);
    },
  );
});
