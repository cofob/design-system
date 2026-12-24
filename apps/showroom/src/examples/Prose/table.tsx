import { Prose } from "@cofob/design-system-react";

export function ProseTableExample() {
  return (
    <Prose>
      <table>
        <thead>
          <tr>
            <th scope="col">Command</th>
            <th scope="col">Key</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>save</code>
            </td>
            <td>
              <kbd>Ctrl+S</kbd>
            </td>
            <td>Saves the file</td>
          </tr>
          <tr>
            <td>
              <code>find</code>
            </td>
            <td>
              <kbd>Ctrl+F</kbd>
            </td>
            <td>Opens the search</td>
          </tr>
        </tbody>
      </table>
    </Prose>
  );
}
