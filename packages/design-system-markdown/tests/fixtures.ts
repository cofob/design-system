/** Uses every kind of node. */
export const everything = `# Title *one*

Setext \`code\` & <b>html</b>
=====

Plain **strong** *emphasis* ~~gone~~ \`code\` <https://a.example> www.b.example me@c.example
soft break\\
hard break [link](/x "Title") [ref][r] ![alt](/i.png "Image") ![refimg][i] [mail](mailto:a@b.c).

[r]: https://ref.example "Ref"
[i]: /ref.png

- one
- two
  1. nested

- [x] done
- [ ] open

  loose

3. three
4. four

> quote
> > nested

| Left | Center | Right |
| :--- | :----: | ----: |
| \`a\\|b\` | b |
| c | d | e | extra |

\`\`\`js title="x"
const a = "<b>" + 1;
\`\`\`

    indented

---

Text[^one] and[^two] again[^one].

[^one]: First **note**.
[^two]:
    Second.

    - list
[^unused]: Not shown.
`;
